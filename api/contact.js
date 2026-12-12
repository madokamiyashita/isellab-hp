// /api/contact.js — Vercel Serverless Function
// 依存: resend (package.json に記載)
// 環境変数: RESEND_API_KEY（Vercel > Settings > Environment Variables に設定済み）

const { Resend } = require('resend');

const NOTIFY_TO = 'info@isellab.co.jp';            // 通知の受信先
const FROM_ADDR = 'iSELLab <info@isellab.co.jp>';  // 送信元（Resendでドメイン認証済み）

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const { category, name, company, email, message } = req.body || {};

  // バリデーション
  if (!category || !name || !email || !message) {
    return res.status(400).json({ ok: false, error: '必須項目が入力されていません。' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ ok: false, error: 'メールアドレスの形式が正しくありません。' });
  }

  const resend = new Resend(process.env.RESEND_API_KEY);

  try {
    // ① 管理者（info@isellab.co.jp）への通知
    await resend.emails.send({
      from: FROM_ADDR,
      to: NOTIFY_TO,
      reply_to: email,
      subject: `【お問い合わせ】${category} — ${name} 様`,
      html: `
        <div style="font-family:sans-serif;max-width:600px;color:#283a4d">
          <h2 style="color:#17345a;font-size:19px">新しいお問い合わせが届きました</h2>
          <table style="border-collapse:collapse;width:100%;font-size:14px;margin-top:12px">
            <tr><th style="text-align:left;padding:10px 16px;background:#eaf4fc;border:1px solid #dce7f1;width:150px;color:#17345a">種別</th>
                <td style="padding:10px 16px;border:1px solid #dce7f1">${esc(category)}</td></tr>
            <tr><th style="text-align:left;padding:10px 16px;background:#eaf4fc;border:1px solid #dce7f1;color:#17345a">お名前</th>
                <td style="padding:10px 16px;border:1px solid #dce7f1">${esc(name)}</td></tr>
            <tr><th style="text-align:left;padding:10px 16px;background:#eaf4fc;border:1px solid #dce7f1;color:#17345a">会社名・クリニック名</th>
                <td style="padding:10px 16px;border:1px solid #dce7f1">${esc(company || '（未記入）')}</td></tr>
            <tr><th style="text-align:left;padding:10px 16px;background:#eaf4fc;border:1px solid #dce7f1;color:#17345a">メール</th>
                <td style="padding:10px 16px;border:1px solid #dce7f1">${esc(email)}</td></tr>
            <tr><th style="text-align:left;padding:10px 16px;background:#eaf4fc;border:1px solid #dce7f1;color:#17345a;vertical-align:top">内容</th>
                <td style="padding:10px 16px;border:1px solid #dce7f1;white-space:pre-wrap">${esc(message)}</td></tr>
          </table>
        </div>
      `,
    });

    // ② 送信者への自動返信
    await resend.emails.send({
      from: FROM_ADDR,
      to: email,
      subject: '【iSELLab】お問い合わせを受け付けました',
      html: `
        <div style="font-family:sans-serif;max-width:600px;color:#283a4d;line-height:1.8">
          <h2 style="color:#17345a;font-size:20px">${esc(name)} 様</h2>
          <p>この度は株式会社iSELLabへお問い合わせいただき、誠にありがとうございます。<br>
          以下の内容でお問い合わせを受け付けました。担当者より改めてご連絡いたします。</p>
          <hr style="border:none;border-top:1px solid #dce7f1;margin:22px 0">
          <table style="border-collapse:collapse;width:100%;font-size:14px">
            <tr><th style="text-align:left;padding:10px 16px;background:#eaf4fc;border:1px solid #dce7f1;width:150px;color:#17345a">種別</th>
                <td style="padding:10px 16px;border:1px solid #dce7f1">${esc(category)}</td></tr>
            <tr><th style="text-align:left;padding:10px 16px;background:#eaf4fc;border:1px solid #dce7f1;color:#17345a;vertical-align:top">内容</th>
                <td style="padding:10px 16px;border:1px solid #dce7f1;white-space:pre-wrap">${esc(message)}</td></tr>
          </table>
          <p style="font-size:12px;color:#5d7488;margin-top:28px">
            ※ このメールは自動送信されています。<br>
            ※ お心当たりのない場合は、お手数ですがこのメールを破棄してください。<br><br>
            株式会社iSELLab　info@isellab.co.jp
          </p>
        </div>
      `,
    });

    return res.status(200).json({ ok: true });

  } catch (error) {
    console.error('Resend error:', error);
    return res.status(500).json({ ok: false, error: '送信処理でエラーが発生しました。' });
  }
}

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

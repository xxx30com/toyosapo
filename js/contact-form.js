// とよサポ 問い合わせフォーム（2026-12-11）
// 送り先は AI秘書の Worker。受け取った内容は閣下の LINE に届く（お客様へのメールは送らない）
(function () {
  var API = window.TSC_API || 'https://ai-hisho.ai-hisho-worker.workers.dev/toyosapo/contact';
  var form = document.getElementById('cform');
  if (!form) return;
  var opened = Date.now();
  var err = document.getElementById('cf-err');
  var btn = document.getElementById('cf-submit');
  var done = document.getElementById('cf-done');

  // ?kind=ホームページ制作 のように来たら、相談の種類を選んでおく
  var kindParam = new URLSearchParams(location.search).get('kind');
  if (kindParam) {
    var sel = form.elements.kind;
    for (var i = 0; i < sel.options.length; i++) {
      if (sel.options[i].text === kindParam) { sel.selectedIndex = i; break; }
    }
  }

  function showError(msg, field) {
    err.textContent = msg;
    err.hidden = false;
    form.querySelectorAll('.bad').forEach(function (el) { el.classList.remove('bad'); });
    if (field) { field.classList.add('bad'); field.focus(); }
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = form.elements;
    var name = f.name.value.trim(), tel = f.tel.value.trim(), email = f.email.value.trim(), msg = f.message.value.trim();
    var telDigits = tel.replace(/[^\d０-９]/g, '');
    if (!name) return showError('お名前をご記入ください。', f.name);
    if (!tel && !email) return showError('電話番号かメールアドレスのどちらかをご記入ください。', f.tel);
    if (tel && (telDigits.length < 10 || telDigits.length > 11)) return showError('電話番号をご確認ください（例：090-1234-5678）。', f.tel);
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showError('メールアドレスをご確認ください。', f.email);
    if (msg.length < 2) return showError('ご相談の内容をご記入ください。', f.message);

    // 全角数字は半角に直して送る
    tel = tel.replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); }).replace(/[－ー―]/g, '-');

    err.hidden = true;
    btn.disabled = true;
    btn.lastChild.textContent = '送信しています…';
    fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: name, tel: tel, email: email,
        area: f.area.value.trim(), kind: f.kind.value, message: msg,
        hp: f.hp.value, t: Date.now() - opened,
        page: (document.referrer && document.referrer.indexOf(location.host) >= 0) ? new URL(document.referrer).pathname.replace(/^\//, '') || 'index.html' : ''
      })
    })
      .then(function (res) { return res.json().catch(function () { return { ok: false }; }); })
      .then(function (data) {
        if (data && data.ok) {
          form.hidden = true;
          done.hidden = false;
          done.focus();
          window.scrollTo({ top: done.getBoundingClientRect().top + window.pageYOffset - 120, behavior: 'smooth' });
          if (window.gtag) gtag('event', 'generate_lead', { method: 'contact_form' });
        } else {
          showError((data && data.error) || '送信できませんでした。時間をおいて、もう一度お試しください。');
        }
      })
      .catch(function () {
        showError('送信できませんでした。通信の状態をご確認のうえ、もう一度お試しください。');
      })
      .then(function () {
        btn.disabled = false;
        btn.lastChild.textContent = 'この内容で送信する';
      });
  });
})();

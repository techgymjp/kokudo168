'use strict';
// 表示言語（15 言語）。文言は js/lang/<言語>.js にある（ja・en ほか）。
// 端末の言語で自動選択し、タイトル画面で切り替えられる。訳がない文言は英語（英語にもなければ日本語）で出す。
// 道路標識や看板など、ゲーム内の風景に描かれた文字は日本の風景としてそのまま日本語にしている
const I18N = (() => {
  // 言語の並び順（タイトル画面の選択肢）。js/lang/ にあるものだけ使う
  const ORDER = ['ja', 'en', 'es', 'pt', 'de', 'fr', 'it', 'ko', 'zh-TW', 'id', 'ru', 'vi', 'tr', 'th', 'ar'];
  const LANGS = window.I18N_LANGS || {};
  const codes = ORDER.filter(c => LANGS[c]);
  const RTL = ['ar'];

  // 端末の言語（ja-JP, zh-Hant-TW, pt-BR など）を、対応している言語に当てはめる
  function match(tag) {
    if (!tag) return null;
    const t = String(tag).toLowerCase();
    if (/^zh/.test(t)) return /hant|tw|hk|mo/.test(t) && LANGS['zh-TW'] ? 'zh-TW' : null;
    if (/^(in|id)\b/.test(t)) return LANGS.id ? 'id' : null;
    const base = t.split(/[-_]/)[0];
    return codes.find(c => c.toLowerCase() === base) || null;
  }

  const STORE_KEY = 'k168_lang';
  let saved = null;
  try { saved = localStorage.getItem(STORE_KEY); } catch (e) { /* 保存不可 */ }
  let lang = LANGS[saved] ? saved : null;
  // web-only:start（?lang=xx はストア用の画像を撮るとき・リンクで言語を指定するとき用。アプリには入れない）
  const q = new URLSearchParams(location.search).get('lang');
  if (q && match(q)) lang = match(q);
  // web-only:end
  if (!lang) {
    const tags = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language];
    for (const tag of tags) { lang = match(tag); if (lang) break; }
  }
  if (!lang) lang = 'en';
  const listeners = [];

  // t('msg.cp', { name: '十津川村', sec: 34 })
  function t(key, vars) {
    let s = LANGS[lang].dict[key];
    if (s === undefined && LANGS.en) s = LANGS.en.dict[key];
    if (s === undefined) s = LANGS.ja.dict[key];
    if (s === undefined) return key;
    return vars ? s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m)) : s;
  }
  // 名所の [名前, 説明]。日本語はコース定義（route.js）の文をそのまま使う。
  // 各言語の landmarks は [名前, 説明] か 説明だけ（名前は英語のものを使う）
  function landmark(title, desc) {
    if (lang === 'ja') return [title, desc];
    const en = (LANGS.en && LANGS.en.landmarks && LANGS.en.landmarks[title]) || [title, desc];
    const v = LANGS[lang].landmarks && LANGS[lang].landmarks[title];
    if (Array.isArray(v)) return v;
    if (typeof v === 'string') return [en[0], v];
    return en;
  }

  // data-i18n（文字）/ data-i18n-html（タグを含む）/ data-i18n-href（リンク先）/ data-i18n-aria の付いた要素を書き換える
  function apply() {
    const root = document.documentElement;
    root.lang = lang;
    root.dir = RTL.includes(lang) ? 'rtl' : 'ltr';
    document.title = t('doc.title');
    document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll('[data-i18n-html]').forEach(el => { el.innerHTML = t(el.dataset.i18nHtml); });
    document.querySelectorAll('[data-i18n-href]').forEach(el => { el.href = t(el.dataset.i18nHref); });
    document.querySelectorAll('[data-i18n-aria]').forEach(el => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
    const sel = document.getElementById('langSel');
    if (sel) {
      if (!sel.options.length) codes.forEach(c => sel.add(new Option(LANGS[c].name, c)));
      sel.value = lang;
    }
  }

  function setLang(l) {
    if (!LANGS[l] || l === lang) return;
    lang = l;
    try { localStorage.setItem(STORE_KEY, l); } catch (e) { /* 保存不可 */ }
    apply();
    listeners.forEach(f => f(l));
  }

  return {
    t, landmark, apply, setLang,
    get lang() { return lang; },
    get rtl() { return RTL.includes(lang); },
    onChange(f) { listeners.push(f); },
  };
})();

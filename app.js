// app.js
import { API_CHAT, API_FEEDBACK, SYSTEM_PROMPT } from './config.js';

const chatEl = document.getElementById('chat');
const formEl = document.getElementById('composer');
const inputEl = document.getElementById('input');
const sendBtn = document.getElementById('send');
const modelEl = document.getElementById('model');

const feedbackBtn = document.getElementById('feedbackBtn');
const feedbackDlg = document.getElementById('feedbackDlg');
const fbForm = document.getElementById('fbForm');
const fbEmail = document.getElementById('fbEmail');
const fbComments = document.getElementById('fbComments');
const fbInclude = document.getElementById('fbInclude');
const fbHint = document.getElementById('fbHint');
const fbCancel = document.getElementById('fbCancel');

const messages = [{ role: 'system', content: SYSTEM_PROMPT }];

function el(tag, attrs={}, ...children){
  const n = document.createElement(tag);
  for (const [k,v] of Object.entries(attrs)) (k === 'class') ? n.className = v : n.setAttribute(k, v);
  for (const c of children) n.append(c);
  return n;
}

function render(){
  chatEl.innerHTML = '';
  for (const m of messages.filter(x => x.role !== 'system')) {
    const who = m.role === 'user' ? 'user' : 'ai';
    const avatar = m.role === 'user' ? 'U' : 'A';
    chatEl.append(
      el('div', { class: `msg ${who}` },
        el('div', { class: 'avatar' }, avatar),
        el('div', { class: 'bubble' }, m.content)
      )
    );
  }
  chatEl.scrollTop = chatEl.scrollHeight;
}

function setBusy(b){
  sendBtn.disabled = b; inputEl.disabled = b;
}

async function send(text){
  messages.push({ role: 'user', content: text });
  render();
  setBusy(true);
  try {
    const resp = await fetch(API_CHAT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: modelEl.value, messages })
    });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}: ${await resp.text()}`);
    const data = await resp.json();
    const content = data?.choices?.[0]?.message?.content ?? '(no content)';
    messages.push({ role: 'assistant', content });
  } catch (e) {
    messages.push({ role: 'assistant', content: `Error: ${e.message}` });
  } finally {
    setBusy(false);
    render();
  }
}

formEl.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = inputEl.value.trim();
  if (!text) return;
  inputEl.value = '';
  send(text);
});
inputEl.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); formEl.requestSubmit(); }
});

feedbackBtn.addEventListener('click', () => feedbackDlg.showModal());
fbCancel.addEventListener('click', () => feedbackDlg.close());

fbForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  fbHint.textContent = 'Sending...';
  const payload = {
    model: modelEl.value,
    userAgent: navigator.userAgent,
    email: fbEmail.value.trim() || '',
    comments: fbComments.value.trim() || '',
    history: fbInclude.checked ? messages.filter(m => m.role !== 'system') : []
  };
  try {
    const r = await fetch(API_FEEDBACK, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!r.ok) throw new Error(await r.text());
    fbHint.textContent = 'Thanks! Feedback recorded.';
    setTimeout(() => feedbackDlg.close(), 700);
    fbForm.reset();
  } catch (err) {
    fbHint.textContent = `Failed: ${err.message}`;
  }
});

render();

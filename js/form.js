// Contact form -> Google Apps Script web app (appends a row to the Google Sheet).
// Replace with your Apps Script /exec URL (or a proxy URL in front of it).
const CONTACT_URL = 'https://script.google.com/macros/s/AKfycbxmYFQpPJh5WU_RcFQurvjAhInrf4hPqz7wGiTvyACksBTL4HRzwZr6Cd1L3hn34Axi/exec';

const contactForm = document.getElementById('contactForm');
const submitBtn = contactForm.querySelector('button[type="submit"]');
const btnOriginalHTML = submitBtn.innerHTML;

// ---- styles for toast + button loader (injected so no CSS file edit is needed) ----
const formStyle = document.createElement('style');
formStyle.textContent = `
#toastWrap { position: fixed; top: 20px; right: 20px; z-index: 99999; display: flex; flex-direction: column; gap: 10px; pointer-events: none; }
.toast { pointer-events: auto; min-width: 240px; max-width: 340px; padding: 12px 16px; border-radius: 10px; color: #fff; font-size: 15px; line-height: 1.4;
  box-shadow: 0 6px 20px rgba(0,0,0,.35); opacity: 0; transform: translateX(30px); transition: opacity .3s, transform .3s; cursor: pointer; }
.toast.show { opacity: 1; transform: translateX(0); }
.toast.success { background: #1f9d55; }
.toast.error { background: #d64545; }
.btn-spinner { display: inline-block; width: 14px; height: 14px; margin-right: 8px; vertical-align: -2px; border: 2px solid currentColor; border-right-color: transparent; border-radius: 50%; animation: btnspin .7s linear infinite; }
@keyframes btnspin { to { transform: rotate(360deg); } }
button[type="submit"].is-loading { opacity: .7; cursor: not-allowed; }
`;
document.head.appendChild(formStyle);

const toastWrap = document.createElement('div');
toastWrap.id = 'toastWrap';
toastWrap.setAttribute('role', 'status');
toastWrap.setAttribute('aria-live', 'polite');
document.body.appendChild(toastWrap);

function showToast(text, type) {
    const el = document.createElement('div');
    el.className = 'toast ' + type;
    el.textContent = text;
    toastWrap.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    const remove = () => {
        el.classList.remove('show');
        setTimeout(() => el.remove(), 300);
    };
    el.addEventListener('click', remove);
    setTimeout(remove, 4500);
}

function setLoading(isLoading) {
    submitBtn.disabled = isLoading;
    submitBtn.classList.toggle('is-loading', isLoading);
    if (isLoading) {
        submitBtn.innerHTML = '<span class="btn-spinner"></span>Sending...';
    } else {
        submitBtn.innerHTML = btnOriginalHTML;
    }
}

contactForm.addEventListener('submit', async function (event) {
    event.preventDefault();
    if (submitBtn.disabled) return;

    const name = contactForm.querySelector('#name').value.trim();
    const emailField = contactForm.querySelector('#email');
    const email = emailField ? emailField.value.trim() : '';
    const message = contactForm.querySelector('#message').value.trim();
    const website = contactForm.querySelector('#website').value; // honeypot, must stay empty

    if (website) return; // bot
    if (!name || !message) {
        showToast('Please fill in both name and message.', 'error');
        return;
    }
    if (name.length > 100 || message.length > 2000) {
        showToast('Name or message is too long.', 'error');
        return;
    }

    setLoading(true);

    try {
        // text/plain keeps this a "simple" request, so no CORS preflight (Apps Script can't answer one).
        const res = await fetch(CONTACT_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({ name, email, message }),
        });
        const data = await res.json();
        if (!data.success) throw new Error('Request failed');
        contactForm.reset();
        showToast('Message sent successfully!', 'success');
    } catch (err) {
        console.error(err);
        showToast('Could not send your message. Please try again.', 'error');
    } finally {
        setLoading(false);
    }
});

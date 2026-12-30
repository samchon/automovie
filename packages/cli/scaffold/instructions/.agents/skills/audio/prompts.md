# Audio prompts

Use [endpoint](models.md) fields for format, duration, language and speaker binding. Omit these settings from prompt text.

## Speech

### Spoken text

Use the exact dialogue. When writing editable lines, spell ambiguous numbers, dates and abbreviations as spoken. Use pronunciation dictionaries, aliases or phonemes where readings matter.

For [receipt-backed dialogue](acquisition.md#eligibility-for-dialogue-lines), keep performance directions outside the exact line text.

### Voice design

Describe lasting vocal traits separately from scene intonation. Reuse a designed voice's accepted audio as a cloning reference. Never rely on a seed alone for identity.

### Performance and dialogue

Describe audible delivery in the documented field or inline notation. Keep directions and speaker names out of plain transcripts to avoid reading them aloud.

During [verification](../development/workflow.md#rounds), test the hardest line first. Cast voices using identical words and [listen](listening.md) before batching.

When individual receipts are required, generate each line separately unless the integration can preserve a complete original audio and receipt pair per line. For recorded exchanges, generate turns together if supported. Otherwise align separate takes to the cut. [Adopt takes](acquisition.md#take-adoption) with text, controls and inputs.

## Voice cloning

Check [permission](acquisition.md#source-choice) first. Clone a voice for new words. Convert a performance to preserve timing and delivery.

1. Choose a clean single-speaker reference matching the target delivery.
2. Trim at phrase boundaries to the required length and match the format.
3. Verify any reference transcript and separate it from new text.
4. Record the accepted reference's digest, conditioning mode and transcript.

Keep one accepted reference per character throughout. Check every take for drift.

### Performance conversion

If the voice drifts but words and timing hold, [separate](film-sound.md#separation) dialogue to preserve music and effects. Convert to the accepted voice. Compare duration and word boundaries. Listen for expression and artifacts before replacing the stem and rechecking [sync](../video/diffusion/finishing.md#partial-repair).

## Effects and ambience

- For effects, name the source, action and sound at the listener's position. Place separate effects in the cut for exact contact times.
- For ambience, describe the steady background sound and permitted changes.

Check repetition counts against the request and inspect loop seams.

## Music

Specify role, instruments, pulse and arrangement, using section-plan, tempo or duration fields when the cue requires them. Measure accepted passages before aligning musical hits to cuts.

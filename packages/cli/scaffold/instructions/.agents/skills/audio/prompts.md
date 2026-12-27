# Audio prompts

Use [endpoint](models.md) fields for format, duration, language and speaker binding. Omit these settings from prompt text.

## Speech

### Spoken text

Write exact lines. Spell ambiguous numbers, dates and abbreviations as spoken. Use pronunciation dictionaries, aliases or phonemes where readings matter. For [direct 3D synthesis](acquisition.md#take-adoption), sent text must match both dialogue line and receipt.

### Voice design

Describe lasting vocal traits separately from scene intonation. Reuse a designed voice's accepted audio as a cloning reference, because a seed alone cannot preserve identity.

### Performance and dialogue

<!-- @reference [ElevenLabs speech prompting](https://elevenlabs.io/docs/overview/capabilities/text-to-speech/best-practices), [Gemini speech generation](https://aistudio.google.com/docs/speech-generation#prompting-guide), and [scenario-labs/skills](https://github.com/scenario-labs/skills): audio prompting uses different delivery and turn syntax. -->

Describe audible delivery in the documented field or inline notation. Keep directions and speaker names out of plain transcripts to avoid reading them aloud.

Generate exchanges together if the model supports turns. Otherwise align separate takes to the cut. Test the hardest line first. Cast voices on identical words and [listen](listening.md) before batching. [Adopt takes](acquisition.md#take-adoption) with text, controls and inputs.

## Voice cloning

Check [permission](acquisition.md#source-choice) first. Clone a voice for new words. Convert a performance to preserve timing and delivery.

Use a clean single-speaker reference matching the target delivery. Trim at phrase boundaries to the required length and match the format. Verify any reference transcript and separate it from new text. Keep one accepted reference per character throughout. Record its digest, conditioning mode and transcript. Check every take for drift.

### Performance conversion

If the voice drifts but words and timing hold, [separate](film-sound.md#separation) dialogue to preserve music and effects. Convert to the accepted voice. Compare duration and word boundaries. Listen for expression and artifacts before replacing the stem and rechecking [sync](../video/diffusion/finishing.md#partial-repair).

## Effects and ambience

<!-- @reference [ElevenLabs sound effects](https://elevenlabs.io/docs/overview/capabilities/sound-effects) distinguishes generation controls from requested repetitions. [Stable Audio prompting](https://stability.ai/guides/stable-audio-3-prompt-guide) describes sources, triggers and acoustic perspective. -->

For effects, name source, action and sound at the listener's position. For ambience, describe the steady bed and permitted changes. Count requested repetitions, check loop seams and place separate effects in the cut for exact contact times.

## Music

<!-- @reference The [ElevenLabs composition endpoint](https://elevenlabs.io/docs/api-reference/music/compose) separates prompt and section-plan modes. -->

Specify role, instruments, pulse and arrangement, using section-plan, tempo or duration fields when the cue requires them. Measure accepted passages before aligning musical hits to cuts.

# Audio prompts

Use [endpoint](models.md) fields for format, duration, language and speaker binding. Omit these settings from prompt text.

## Speech

### Spoken text

Use the exact dialogue. When writing editable lines, spell ambiguous numbers, dates and abbreviations as spoken. Use pronunciation dictionaries, aliases or phonemes where readings matter.

For [direct 3D synthesis](acquisition.md#take-adoption), the text sent must match both the dialogue line and the receipt.

### Voice design

Describe lasting vocal traits separately from scene intonation. Reuse a designed voice's accepted audio as a cloning reference, because a seed alone cannot preserve identity.

### Performance and dialogue

<!-- @reference [ElevenLabs speech prompting](https://elevenlabs.io/docs/overview/capabilities/text-to-speech/best-practices), [Gemini speech generation](https://aistudio.google.com/docs/speech-generation#prompting-guide), and [scenario-labs/skills](https://github.com/scenario-labs/skills): audio prompting uses different delivery and turn syntax. -->

Describe audible delivery in the documented field or inline notation. Keep directions and speaker names out of plain transcripts to avoid reading them aloud.

Test the hardest line first. Cast voices using identical words and [listen](listening.md) before batching.

Generate exchanges together if the model supports turns. Otherwise align separate takes to the cut. [Adopt takes](acquisition.md#take-adoption) with text, controls and inputs.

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

<!-- @reference [ElevenLabs sound effects](https://elevenlabs.io/docs/overview/capabilities/sound-effects) distinguishes generation controls from requested repetitions. [Stable Audio prompting](https://stability.ai/guides/stable-audio-3-prompt-guide) describes sources, triggers and acoustic perspective. -->

- For effects, name the source, action and sound at the listener's position. Place separate effects in the cut for exact contact times.
- For ambience, describe the steady background sound and permitted changes.

Check repetition counts against the request and inspect loop seams.

## Music

<!-- @reference The [ElevenLabs composition endpoint](https://elevenlabs.io/docs/api-reference/music/compose) separates prompt and section-plan modes. -->

Specify role, instruments, pulse and arrangement, using section-plan, tempo or duration fields when the cue requires them. Measure accepted passages before aligning musical hits to cuts.

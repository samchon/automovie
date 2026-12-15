# Voice cloning

Use reference-conditioned speech synthesis for new words in an existing voice. Convert a performance to retain its delivery. For a new voice, use [voice design](prompts.md#voice-design).

## Reference and transcript

Check permission under [source choice](../acquisition.md#source-choice) before cloning or converting a voice. Verify cloning support in the required language.

Use a clean single-speaker reference whose delivery fits the task. Continuation carries its emotion, pace and recording character. Trim at complete phrase boundaries and retain the padding the model requires.

Match reference length and format to the model. Verify any reference transcript against the reference audio. Keep it separate from the new words.

## New speech

Bind each character to the same accepted reference bytes throughout. Follow the checkpoint’s instructions for reference-only or transcript-conditioned input.

Use [prompts](prompts.md) for lines and delivery. Verify a [first take](prompts.md#first-take) before batching. Check each take for variation even with a fixed reference.

Record reference digest, conditioning mode and transcript when used under [media records](../../production/media-records.md#records). Fine-tuning also needs training recordings and separate verification.

## Performance conversion

When the words and delivery already work but the voice drifts, convert the existing speech to the accepted voice. [Separate](../film-sound.md#separation) dialogue from the mix first so music and effects are not converted with it.

Compare duration and word boundaries with the source. [Listen](../listening.md#listening-and-acceptance) for retained expression, voice identity and artifacts. Replace the dialogue stem and recheck [synchronization](../../video/diffusion/finishing.md#partial-repair). Finish the affected [mix](../film-sound.md).

# Audio acquisition

## Source choice

Start with the user's recordings or provider. [Research](../story/research.md) reference sounds affecting cues. Compare libraries, hosted models and local models by language, performance, privacy, cost and time.

Check each asset's terms on [Freesound](https://freesound.org/) and [OpenGameArt](https://opengameart.org/). Clear [all rights](../production/media-records.md#records) for the intended use.

- Check commercial use, picture sync and raw-file redistribution even for CC0.
- Provide CC BY credit when required.
- For music, clear both composition and recording rights.
- Clone or design a voice based on a real person only with recorded consent and any required provider verification.

## Voice preview

Preview a voice before video generation only if the user requests it. Include effects only if also requested. Play the preview beside the motion hint. Specify required sound again in later film requests.

## Take adoption

Keep accepted bytes under [media records](../production/media-records.md#records). Convert only copies. [Listen](listening.md) to each regeneration as a new take.

### Eligibility for dialogue lines

Use `sound.lines` only for a generated line with its own original mono 32-bit float WAVE and matching `IAutoMovieProductionTtsReceipt`. Require the exact line ID, text sent to synthesis, request, generator and runtime provenance, sample rate, count and PCM digest. Store the unchanged receipt beside the original audio. Resolve every admission finding before accepting it. Regenerate for changes.

Treat live speech, a joint take without separate original pairs, converted audio and synthesis without a complete receipt as recordings. Use audio cues for individual recordings or an external mix for finished audio. Never split a take and invent receipts for its parts.

### Timing

Time dialogue, captions, cuts and cues to accepted bytes. If timing differs, adjust the shot or take, or [resolve a script change](../story/repair.md#where-a-decision-belongs).

Keep accepted tempo maps for timing and generate cue sheets from the locked cut.

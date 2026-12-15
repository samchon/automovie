# Audio acquisition

Use this route for audio sourced separately from video, including previews and standalone audio.

Before wiring audio, check the installed format and mixing contracts and the delivery host's supported path. Follow [source layout](../development/source-layout.md) for setup and secrets.

## Source choice

Start with the user's recordings or provider. [Research](../story/planning/research.md) reference sounds that affect a cue or source choice. Compare libraries, hosted and local generation by language, performance, privacy, cost and time. Reuse connectors and CLI tools.

Check [all rights layers](../production/media-records.md#records) for commercial use, adaptation, attribution and release. Check synchronization and raw-file distribution separately. For recorded music, clear composition synchronization and recording master use.

Clone or design a voice after a real person only with that person's recorded consent. Use the provider's own voice verification where it has one.

## Speech

### Generating speech

Use audio prompts for text and voice design, reference-conditioned synthesis for new lines in an accepted voice, or performance conversion to retain an existing delivery.

### Voice preview

Generate a voice preview only when the user requests one before video generation. Include effects only on request.

Play it alongside the motion hint. Include the required sound in the film request even after preview approval.

## Takes

### Take adoption

<!-- @reference `IAutoMovieProductionTtsReceipt` in `@automovie/interface` defines the generated line, original samples and receipt version. -->

Keep accepted bytes under [media records](../production/media-records.md#records). Treat every regeneration as a new take for [listening](listening.md#listening-and-acceptance).

For each synthesized line in a direct 3D sound list, keep the original mono 32-bit float WAVE at the model’s sample rate beside a version 7 `IAutoMovieProductionTtsReceipt`. Follow its JSDoc. The receipt identifies the samples and the render resamples them.

For other outputs, retain the original and convert a copy to an admitted format at the required rate.

Measure duration and trims from the accepted bytes. Time dialogue, captions, cuts and cues to them. If a line does not fit, adjust the script or shot, or revise the take. Regenerate a receipt-bound line instead of editing its file or receipt. [Listen again](listening.md#listening-and-acceptance) after changes.

Keep each accepted music take’s tempo map for screenplay and scene timing. Make the cue sheet from the locked cut.

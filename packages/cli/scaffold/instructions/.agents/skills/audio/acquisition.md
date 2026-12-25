# Audio acquisition

## Source choice

Start with the user's recordings or provider, and [research](../story/research.md) reference sounds that affect a cue. Compare libraries, hosted and local generation by language, performance, privacy, cost and time.

[Freesound](https://freesound.org/) and [OpenGameArt](https://opengameart.org/) list terms per asset. Clear [every rights layer](../production/media-records.md#records), commercial use included. Check separately whether the sound may be synchronized to a picture and whether its raw file may be passed on, even for [CC0](https://creativecommons.org/publicdomain/zero/1.0/) assets. Give the credit that [CC BY](https://creativecommons.org/licenses/by/4.0/) asks for. For recorded music, clear both the composition and the recording.

Clone or design a voice after a real person only with that person's recorded consent. Use the provider's own voice verification where it has one.

## Voice preview

Generate a voice preview only when the user requests one before video generation, with effects only on request, and play it alongside the motion hint. A later film request still states the required sound.

## Take adoption

<!-- @reference `IAutoMovieProductionTtsReceipt` in `@automovie/interface` defines the generated line, original samples and receipt version. -->

Keep accepted bytes under [media records](../production/media-records.md#records), and convert only a copy. Every regeneration is a new take for [listening](listening.md).

For each synthesized line in a direct 3D sound list, keep the original mono 32-bit float WAVE at the model's sample rate beside its `IAutoMovieProductionTtsReceipt`. Regenerate a receipt-bound line instead of editing its file or receipt.

Time dialogue, captions, cuts and cues to the accepted bytes. If a line does not fit, adjust the script or shot, or revise the take. Keep each accepted music take's tempo map for scene timing, and make the cue sheet from the locked cut.

# Assembly and handoff

## Film assembly

Build one film per screenplay folder. Preserve cuts, pauses, transitions, titles and [control channels](../motion/shot.md#preserve-the-cue).

Repeat the [motion preflight](../motion/playback.md#before-capture) on the assembled film. In viewing order, check scenes against the screenplay for omissions, unintended repeats and shifts in audience knowledge.

## Render

<!-- @reference `AutoMovieRenderVideo.planVideoEncoding`, `AutoMovieRenderVideo.DELIVERY_FORMATS`, `AutoMovieRenderProductionAacProfile` and `AutoMovieRenderMp4SrgbColour` in `@automovie/render` define the native and shipped delivery profiles; `RENDER_OPTIONS` in `@automovie/host` documents `--background` and `--passes`. -->

Check the [delivery profile](project-context.md#the-delivery-profile) against the encoder before rendering. Choose a duration yielding whole frames at the exact frame rate. For the default full-range sRGB-tagged H.264 MP4, use positive even dimensions. A soundtrack adds one 48 kHz stereo AAC track.

Plan separate assembly for unsupported formats. Verify the decoded file after any conversion.

Render a transparent beauty layer with `--background transparent` (or `--delivery layer`). With `--passes`, each guide keeps alpha where it drew.

On a new host or after an export change, decode one shot across a join before rendering more. After each conversion, compare darks, highlights and color range with the delivery renderer or graded take at matched frames.

Render the full hint or direct 3D film with `pnpm run render --subject <name>` after [passage review](../motion/playback.md#passage-review). For a generated film, assemble finished takes and [composited elements](../video/diffusion/finishing.md#compositing).

Leave the production untouched during rendering. Finish edits before resuming with `--checkpoint-dir`. Changed checkpoint inputs restart frame rendering.

### Required contact checks

<!-- @reference `IAutoMovieStagingAudit` in `@automovie/interface`; `IAutoMovieRenderFilmProduction.inspectionChecks` and `IAutoMovieRenderSelectPlacedChecksContinuity` in `@automovie/render`. -->

The [motion audit](checks.md#motion-audit) judges only declared contacts. Declare these contacts in staging and require a passing audit before rendering.

- each support contact of a performer or vehicle (foot, hoof, wheel, seat)
- each attachment between an object and its carrier
- each prop handover, with both holders

For tracks spanning a cut, return `continuity` checks from `AutoMovieRenderInspection.selectPlacedChecks` in the film's `inspectionChecks`, each with `required: true`.

### Black, still and silent stretches

Check each stretch flagged in `render-report.json`'s `findings` against the decoded cut. Add the reported `delivery.allowances` entry only for intentional stretches. Repair the rest. Never allow stretches caused by encoding or left unchecked.

### Other deliveries

<!-- @reference `readDeliveryProfile` and `readDeliveryFormat` in `@automovie/host` and `AutoMovieRenderVideo.DELIVERY_FORMATS` in `@automovie/render` define `automovie.deliveries`. -->

Declare alternate outputs (web size, silent cut, editing intermediate) under `automovie.deliveries` in `package.json` with `base` (`film` or `layer`) and overrides. Render with `--delivery <name>`.

- Set `audio` to `film` or `none` (`layer` accepts only `none`).
- Use a shipped `format` (`h264`, `hevc-pq`, `prores-hq`, `av1`) or `IAutoMovieDeliveryFormat`. Omit `format` on `layer`.
- Optional `suffix` must match the container (`.mp4` or `.mov`) when `format` is set.
- With `format`, `crf` starts at 0 on the encoder's scale. Without `format`, x264 takes `(0, 51]`. Omit `crf` on `layer`.
- List content checks to report in `checks`. Never shorten `checks` to pass one.

## Captions

<!-- @reference [DCMP's captioning guidance](https://dcmp.org/learn/225-captioning-tip-sheet) on essential sounds and audience knowledge; [Netflix timed text guides](https://partnerhelp.netflixstudios.com/hc/en-us/articles/217350977) on distributor and language conventions. -->

Align captions for the accepted cut's spoken words to decoded audio. Return unapproved wording changes to their owner. Move a caption boundary to a nearby cut only if speech and reveal timing hold.

Include essential non-speech sounds. Identify speakers using only what the audience knows then.

Follow the delivery profile's style guide for line length, count, reading speed, duration, speaker labels, bracketed sounds and lyric markers.

Deliver [WebVTT](https://www.w3.org/TR/webvtt1/), [IMSC](https://www.w3.org/TR/ttml-imsc1.2/) or SRT as specified. Burn captions in only when required.

Play the captioned cut with audio. Check placement against screen text and action, including the first and last cues.

## Handoff

[Measure](../review/delivery-review.md#measurement-and-comparison) the assembled file against its profile and follow [delivery repairs](../review/delivery-review.md#repairs) on failure. Hand off these items.

- revision, media IDs, fixed inputs, source, dependencies and rerun commands
- checks, observers and remaining limits
- shot names, frame ranges, cameras and lenses for a hint
- rights, attribution, generation requests and derivatives
- takes with content credentials and required disclosures
- cue sheet when music rights or the release require one

Take frame ranges from `cut` in the [verified render report](media-records.md#render-reports), or from decoded presentation times for external assembly. Keep secrets out of the handoff.

# Assembly and handoff

## Film assembly

Build one film per screenplay folder, and repeat the [motion preflight](../motion/playback.md#before-capture) on the assembled film. Compare the assembled scenes with the screenplay in viewing order for omissions, unintended repeats and changes in what the audience knows. Carry the composed cuts, pauses, transitions, titles and [control channels](../motion/shot.md#preserve-the-cue) into assembly.

## Render

<!-- @reference `AutoMovieRenderVideo.planVideoEncoding`, `AutoMovieRenderVideo.DELIVERY_FORMATS`, `AutoMovieRenderProductionAacProfile` and `AutoMovieRenderMp4SrgbColour` in `@automovie/render` define the native and shipped delivery profiles; `RENDER_OPTIONS` in `@automovie/host` documents `--background` and `--passes`. -->

Check the [delivery profile](project-context.md#the-delivery-profile) against the encoder before committing to a render. By default it writes H.264 in MP4 with full-range samples tagged as sRGB, at a positive even raster and an exact frame rate, and one 48 kHz stereo AAC track when the film has a soundtrack. Set a duration that yields whole frames. Plan separate assembly for what no delivery can write, and check the decoded final file after any conversion.

Render a transparent beauty layer with `--background transparent` (or `--delivery layer`). It also accepts `--passes`, and each guide pass keeps in alpha where it drew something.

For a new host or changed export, decode a shot through a join before scaling. Compare matched frames with the delivery renderer or graded take and on both sides of any conversion or lossy intermediate, and verify darks, highlights and colors under the declared color range.

Render the whole hint or direct 3D film with `pnpm run render --subject <name>` after [passage review](../motion/playback.md#passage-review). For a generated film, assemble finished takes and any [composited elements](../video/diffusion/finishing.md#compositing).

Leave the production unchanged while frames are drawn, and finish other edits before resuming a render from `--checkpoint-dir`, because any changed file, even a note, starts new frames.

### Required contact checks

<!-- @reference `IAutoMovieStagingAudit` in `@automovie/interface`; `IAutoMovieRenderFilmProduction.inspectionChecks` and `IAutoMovieRenderSelectPlacedChecksContinuity` in `@automovie/render`. -->

The [motion audit](checks.md#motion-audit) judges a contact only where a staging states it. Before rendering, state these in the stagings and require the audit to pass:

- each support contact of a performer or vehicle, such as a foot, hoof, wheel or seat
- each attachment of an object to the performer or object that carries it
- each prop that changes hands, with both holders

For tracks that span a cut, return the `continuity` checks of `AutoMovieRenderInspection.selectPlacedChecks` from the film's `inspectionChecks`, each marked `required: true`, because a render proceeds without a check nobody declared.

### Black, still and silent stretches

In a film with a delivery intent, any such stretch that no entry of `delivery.allowances` covers is recorded in `render-report.json`'s `findings`. Repair the stretch. Add the entry the finding prints only when the film or soundtrack means it, and verify it in the decoded cut. No allowance covers a stretch the encoding added or one that could not be compared.

### Other deliveries

<!-- @reference `readDeliveryProfile` and `readDeliveryFormat` in `@automovie/host` and `AutoMovieRenderVideo.DELIVERY_FORMATS` in `@automovie/render` define `automovie.deliveries`. -->

For another file of the same film, such as a smaller one for the web, a silent cut or an editing intermediate, declare it under `automovie.deliveries` in `package.json` with its `base` (`film` or `layer`) and what differs from it:

- `audio`: `film` or `none` (a `layer` carries no sound and accepts only `none`)
- `format`: a shipped format name (`h264`, `hevc-pq`, `prores-hq`, `av1`) or a full `IAutoMovieDeliveryFormat` object (a `layer` takes no `format`)
- `suffix`: optional file ending; without `suffix`, a delivery with `format` ends in that format's container (`.mp4` or `.mov`), and with `format`, `suffix` must end in that container
- `crf`: with `format`, a number from 0 on that encoder's own scale; without `format`, above 0 and at most 51 for x264 (a `layer` takes no `crf`)
- `checks`: content checks to report; never shorten `checks` to pass one

Render it with `--delivery <name>`.

## Captions

<!-- @reference [DCMP's captioning guidance](https://dcmp.org/learn/225-captioning-tip-sheet) on essential sounds and using the information available to hearing viewers. -->

Caption the words in the accepted cut, aligned to its decoded audio, and return an unapproved change of words to its owner. Use a nearby cut for a caption boundary only if it keeps the timing of speech and reveals. For accessibility, include the sounds needed to understand the scene, and identify a speaker or source using only what the audience knows at that moment.

<!-- @reference [Netflix timed text guides](https://partnerhelp.netflixstudios.com/hc/en-us/articles/217350977) give distributor- and language-specific examples. -->

Follow the delivery profile's style guide for line length and count, reading speed, duration, speaker identification, bracketed sounds and lyric markers. Deliver the required format, such as [WebVTT](https://www.w3.org/TR/webvtt1/), [IMSC](https://www.w3.org/TR/ttml-imsc1.2/) or SRT, and burn captions into the picture only where required.

Play the delivered picture and audio with the tracks enabled, and check placement against screen text and action and the first and last cues.

## Handoff

[Measure](../review/delivery-review.md#measurement-and-comparison) the assembled file against its profile and follow [delivery repairs](../review/delivery-review.md#repairs) for a failed cut. Hand off:

- the revision, media IDs, fixed inputs, source, dependencies and rerun commands
- checks, observers and outstanding limits
- shot names, frame ranges, cameras and lenses for a hint
- rights, attribution, generation requests and their derivatives
- takes with content credentials and the locked cut's required disclosures
- a cue sheet when music rights or the release require one

Take frame ranges from `cut` in the [verified render report](media-records.md#render-reports), or for an external assembly from the decoded cut's presentation times. Keep secrets out of the handoff.

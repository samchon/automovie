# Assembly and handoff

## Film assembly

Build one film per screenplay folder. Preserve cuts, pauses, transitions, titles and [control channels](../motion/shot.md#preserve-the-cue).

Repeat the [motion preflight](../motion/playback.md#before-capture) on the assembled film. In viewing order, check scenes against the screenplay for omissions, unintended repeats and shifts in audience knowledge.

## Render

Check the [delivery profile](project-context.md#the-delivery-profile) against the encoder before rendering. Choose a duration yielding whole frames at the exact frame rate. For the default full-range sRGB-tagged H.264 MP4, use positive even dimensions. For a soundtrack in this format, require one 48 kHz stereo AAC track.

Plan separate assembly for unsupported formats. Verify the decoded file after any conversion.

Render a transparent beauty layer with `--background transparent` or `--delivery layer`. With `--passes`, use each guide's alpha to identify drawn areas.

On a new host or after an export change, decode one shot across a join before rendering more. After each conversion, compare darks, highlights and color range with the delivery renderer or graded take at matched frames.

Render the full hint or direct 3D film with `pnpm run render --subject <name>` after [passage review](../motion/playback.md#passage-review). For a generated film, assemble finished takes and [composited elements](../video/diffusion/finishing.md#compositing).

Leave the production untouched during rendering. Finish edits before resuming with `--checkpoint-dir`. Expect frame rendering to restart if checkpoint inputs changed.

### Required contact checks

Declare the attachment sites and intervals for all required contacts in staging and require a passing [motion audit](checks.md#motion-audit) before rendering. Never count undeclared contacts as audited. Include these contacts.

- each support contact of a performer or vehicle
- each attachment between an object and its carrier
- each prop handover, with both holders

For each tracked placement, including tracks spanning a cut, return `continuity` checks from `AutoMovieRenderInspection.selectPlacedChecks` in the film's `inspectionChecks`, each with `required: true`.

Set displacement and rotation limits separately from required placement.

For continuous steps within a shot, set `maxSpeed` in meters per shot-local second to constrain displacement and `maxAngularSpeed` in radians per shot-local second to constrain rotation. Omit a limit only if that motion is unrestricted.

For extra allowance per step, set both `tolerance.distance` in meters and `tolerance.angle` in radians. Use zero for an unused allowance. Never rely on these checks across cuts or declared breaks.

For a required match across a hard cut, set `IAutoMovieSequenceShot.continuity` on the incoming play. Use consecutive plays of the same scene with the same rig and no intervening transition. Preserve intentional breaks.

For each check, name the staged body in `node`, choose the `component` and set the maximum change in `tolerance`.

- For `translation` use meters. For `rotation` use radians. Specify `link` to check one link or omit it to check all links.
- For `weights`, omit `link`. Set one tolerance for the greatest change across all the body's channels, each measured in its own units. Never repeat the check to select individual channels.

### Black, still and silent stretches

Check each stretch flagged in `render-report.json`'s `findings` against the decoded cut. Add the reported `delivery.allowances` entry only for intentional stretches. Repair the rest. Never allow stretches caused by encoding or left unchecked.

### Other deliveries

Declare alternate outputs under `automovie.deliveries` in `package.json` with `base` (`film` or `layer`) and overrides. Render with `--delivery <name>`.

- Set `audio` to `film` or `none` (`layer` accepts only `none`).
- Use a shipped `format` (`h264`, `hevc-pq`, `prores-hq`, `av1`) or `IAutoMovieDeliveryFormat`. Omit `format` on `layer`.
- When setting `format`, match any `suffix` to the container (`.mp4` or `.mov`).
- With `format`, choose `crf` on the encoder's scale starting at 0. Without `format`, use `(0, 51]` for x264. Omit `crf` on `layer`. The [delivery profile](project-context.md#the-delivery-profile) records the target format and its encoder.
- List content checks to report in `checks`. Never shorten `checks` to pass one.

## Captions

Align captions for the accepted cut's spoken words to decoded audio. Return unapproved wording changes to their owner. Move a caption boundary to a nearby cut only if speech and reveal timing hold.

Include essential non-speech sounds. Identify speakers using only what the audience knows then.

Follow the delivery profile's style guide for line length, count, reading speed, duration, speaker labels, bracketed sounds and lyric markers.

Deliver WebVTT, IMSC or SRT as specified. Burn captions in only when required.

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

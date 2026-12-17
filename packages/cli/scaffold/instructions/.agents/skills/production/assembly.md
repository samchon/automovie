# Assembly and handoff

## Film assembly

Verify [subject registration](../development/modules.md#shots-and-films) and repeat the [motion preflight](../motion/playback.md#before-capture) on the assembled film before capture.

Build one film per screenplay folder. Compare the assembled scenes with the screenplay in viewing order. Check for omissions, unintended repeats and changes in what the audience knows. Carry the composed cuts, pauses, transitions, titles and [control channels](../motion/shot.md#preserve-the-cue) into assembly. Schedule cuts with [frame evaluation](../motion/playback.md#sample-the-shot).

The render, capture and inspector use the film's `playback` transitions. `crossDissolve` mixes overlapping shots. `fade` dips through black. Both require [`seekShot`](../development/modules.md#shots-and-films).

## Render

<!-- @reference `AutoMovieRenderVideo.planVideoEncoding`, `AutoMovieRenderProductionAacProfile` and `AutoMovieRenderMp4SrgbColour` in `@automovie/render` define the native profile. -->

Check the [delivery profile](project-context.md#the-delivery-profile) against the native encoder before committing to a render. Its normal output is full-range sRGB H.264 MP4 at a positive even raster and an exact frame rate. Set a duration that yields whole frames.

The encoder writes one 48 kHz stereo AAC track when given a soundtrack. Plan separate assembly for other formats, color encodings or additional tracks. Check the decoded final file after any conversion.

For a new host or changed export, decode a shot through a join before scaling. Compare matched frames with the delivery renderer or graded take and on both sides of any conversion or lossy intermediate. Verify darks, highlights and colors under the declared color range.

Before rendering, return the applicable checks from the film's `inspectionChecks` with `AutoMovieRenderInspection.selectPlacedChecks` from `@automovie/render`. The audit treats undeclared checks as unsupported and lets the render proceed.

| Check | Include |
| --- | --- |
| `supports` | Each planted support of a staged person |
| `grips` | Each held prop |
| `custody` | Each prop that changes hands |
| `continuity` | Tracks that span a cut |

Bind each grip and support to a socket with a rigid, right-handed world frame. Under the Human representation's `AutoMovieHumanCanonicalBody.REFLECTION`, apply that reflection to the socket to cancel the mirror. For other rigs verify the actual socket transforms. Custody reads the holder from the scene graph, so parent a held prop under its holder's socket for each hold.

Mark each check `required: true`. A required check that fails, or that the render cannot observe, blocks the render.

Declare an intentional blackout or still hold in `delivery.allowances` if it triggers a content check. Name the detector and exact interval. Verify those frames in the decoded cut.

After [segment review](../motion/playback.md#watch-the-passage), render the whole hint or direct 3D film with `pnpm run render --subject <name>`. For generated film, assemble finished takes and any [composited elements](../video/diffusion/finishing.md#compositing).

To resume a render, pass `--checkpoint-dir` and `--checkpoint-identity`. Hash the manifest of the exact source, dependencies, props, assets and browser installation with SHA-256. Include any speech file or receipt that drives the picture. Keep the manifest with the report. Use a new identity and directory when those inputs change.

Include only commissioned [sound](../audio/film-sound.md) and [captions](captions.md). [Measure](../review/delivery-review.md#measurement-and-comparison) the assembled file against its profile.

## Repair and delivery

Follow [delivery repairs](../review/delivery-review.md#repairs) for a failed cut. Include the following in the handoff.

- Revision, media IDs, fixed inputs, source, dependencies and rerun commands
- Checks, observers and outstanding limits
- Shot names, frame ranges, cameras and lenses for a hint
- Rights, attribution, generation requests and their derivatives
- Takes with content credentials and the locked cut's required disclosures
- A cue sheet when music rights or the release require one

For an AutoMovie render, take frame ranges from `cut` in the [verified render report](media-records.md#render-reports). For an external assembly, take them from the decoded cut's presentation times. Keep secrets out of the handoff.

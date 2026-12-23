# Assembly and handoff

## Film assembly

Verify [subject registration](../development/modules.md#shots-and-films) and repeat the [motion preflight](../motion/playback.md#before-capture) on the assembled film before capture.

Build one film per screenplay folder. Compare the assembled scenes with the screenplay in viewing order. Check for omissions, unintended repeats and changes in what the audience knows. Carry the composed cuts, pauses, transitions, titles and [control channels](../motion/shot.md#preserve-the-cue) into assembly. Schedule cuts with [frame evaluation](../motion/playback.md#sample-the-shot).

## Render

<!-- @reference `AutoMovieRenderVideo.planVideoEncoding`, `AutoMovieRenderProductionAacProfile` and `AutoMovieRenderMp4SrgbColour` in `@automovie/render` define the native profile. -->

Check the [delivery profile](project-context.md#the-delivery-profile) against the native encoder before committing to a render. The encoder writes H.264 in MP4 with full-range samples tagged as sRGB, at a positive even raster and an exact frame rate. Set a duration that yields whole frames.

Given a soundtrack, the encoder writes one 48 kHz stereo AAC track; without one, the output has no audio stream. Plan separate assembly for any other format, color encoding or track. Check the decoded final file after any conversion.

For a new host or changed export, decode a shot through a join before scaling. Compare matched frames with the delivery renderer or graded take and on both sides of any conversion or lossy intermediate. Verify darks, highlights and colors under the declared color range.

Before rendering, return the applicable checks from the film's `inspectionChecks` with `AutoMovieRenderInspection.selectPlacedChecks` from `@automovie/render`. State the same `supports` and `grips` windows in the film's `contactRoles`, so that contact between two output frames is judged by them. The audit treats undeclared checks as unsupported and lets the render proceed.

| Check | Include |
| --- | --- |
| `supports` | Each declared support contact of a performer, such as a foot, hoof, wheel or seat |
| `grips` | Each declared attachment of an object to the performer or object that carries it |
| `custody` | Each prop that changes hands |
| `continuity` | Tracks that span a cut |

<!-- @reference `IAutoMoviePerformanceReader.contacts` and `custody` in `@automovie/interface`; `IAutoMovieRenderSelectPlacedChecksGripWindow` and `IAutoMovieRenderSelectPlacedChecksSupportPhase` in `@automovie/render`. -->

Build the windows from the compiled performance instead of listing them again.

- For a grip, read `custody`. Its `interval` gives the window, `carrier` and `site` name the socket, and `frame` is the expected prop frame. When `moving` is true, sample the expected frame instead of holding `frame`.
- For a performer's support, read the entries of `contacts` that bear on a surface. `start` and `end` give the window, and `part` and `support` name the two sides.
- Convert these times to the displayed film clock when the film trims or retimes the performance.
- State a window by hand only for a contact the performance does not list, such as a wheel on its road. Take its times from the declaration that moves the object.

Bind each grip and support to a socket with a rigid, right-handed world frame. A socket whose world matrix has a negative determinant is mirrored. Cancel the mirror with the reflection its representation applies, which for the Human representation is `AutoMovieHumanCanonicalBody.REFLECTION`. Custody reads the holder from the scene graph, so parent a held prop under its holder's socket for each hold.

Mark each check `required: true`. A required check that fails, or that the render cannot observe, blocks the render.

Declare an intentional blackout or still hold in `delivery.allowances` if it triggers a content check. Name the detector and exact interval. Verify those frames in the decoded cut.

After [passage review](../motion/playback.md#passage-review), render the whole hint or direct 3D film with `pnpm run render --subject <name>`. For generated film, assemble finished takes and any [composited elements](../video/diffusion/finishing.md#compositing).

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

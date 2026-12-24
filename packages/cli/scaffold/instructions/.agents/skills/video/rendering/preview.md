# Direct film render review

## Preview the cut

<!-- @reference [Cinematic 3D Production's viewport-first guide](https://github.com/Kian-hdr/cinematic-3d-production/blob/7e378347d4f22bdb0e1bab725c377ee8ade388f8/references/viewport-first-production.md) distinguishes full timed playback from a short native-quality proof. [Blender Studio animation](https://studio.blender.org/tools/artist-guide/shot-production/animation) reviews blocked action in the edit. -->

Judge pace, action and framing in inexpensive playback of the timed cut. Use a timed export if playback drops frames. Locate spatial defects on [frames](../../visual-debugging/capture.md#times) around decisive action and joins.

Preview an interval with `pnpm run render --draft --subject <name> --from <s> --to <s>`. The default output is `media/automovie/<name>/previews/draft.mp4`. Give each retained variant its own `--out` directory.

A draft keeps the subject's own size and rate. When that draws too slowly, give a smaller even `--size` in the same proportions or a lower `--fps`.

Omit `--views` for the delivery camera or select one inspection view. Expose hidden relationships with `--grid`, `--trail` or `--overlay`. At `--slow-motion 0.2`, one playback second covers 0.2 source seconds. Record the observed rate and leave normal-speed review open until watched.

Before a costly full render, inspect a short beauty passage at delivery size with the intended effects. Include a representative cut, support change or focus move. For a shorter delivery-quality render, register a subject preserving the production source, placements, intervals and joins.

## Beauty checks

<!-- @reference `IAutoMovieFilmOptics.samples` distinguishes delivery and plain beauty capture from single-sample diagnostics. `IAutoMovieRenderFilmProduction.inspectionCamera` documents the exact pixel audit's scope. -->

Use delivery rendering or plain beauty capture for shutter and lens sampling. Guide passes and the interactive viewer are diagnostic views. Compare consecutive frames and the played cut where an effect depends on time.

- Check that the finished silhouette serves the adopted look.
- Follow contacts and moving edges for intersections, hidden cues and flicker.
- Check the cut for lost focus, broken shadows or unintended exposure jumps.
- Follow actor and prop state through transitions and sampled shot tails.

The exact camera occlusion audit can refuse transmissive glass, cutout foliage or two-sided cloth. Keep each required numeric limit open until a supported check measures it.

## Decoded picture

<!-- @reference [Cinematic 3D Production's quality and delivery guide](https://github.com/Kian-hdr/cinematic-3d-production/blob/7e378347d4f22bdb0e1bab725c377ee8ade388f8/references/quality-and-delivery.md) verifies the decoded output. [three.js color management](https://threejs.org/manual/pages/color-management.html) distinguishes output encoding from scene lighting. -->

Compare drawn and decoded frames at matched times and delivery size on the same display path. Interpret each color encoding before comparing tone. Check thin saturated edges, dark areas and small lettering. Repair the export for defects first visible after decoding.

Use an external renderer only through a verified export that preserves the commissioned shots, controls and effects.

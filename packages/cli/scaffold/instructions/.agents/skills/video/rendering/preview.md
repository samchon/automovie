# Direct film render review

## Preview the cut

<!-- @reference [Cinematic 3D Production's viewport-first guide](https://github.com/Kian-hdr/cinematic-3d-production/blob/7e378347d4f22bdb0e1bab725c377ee8ade388f8/references/viewport-first-production.md) distinguishes full timed playback from a short native-quality proof. [Blender Studio animation](https://studio.blender.org/tools/artist-guide/shot-production/animation) reviews blocked action in the edit. -->

Judge pace, action and framing in inexpensive playback of the timed cut, exported if playback drops frames. Preview an interval with `pnpm run render --draft --subject <name> --from <s> --to <s>`, and give each variant you keep its own `--out`. When a draft draws too slowly, lower its `--size` in the same proportions or its `--fps`. A slow-motion draft leaves normal-speed review open.

Expose hidden relationships with `--grid`, `--trail` or `--overlay`, and locate spatial defects on [frames](../../visual-debugging/capture.md#times) around decisive action and joins.

Before a costly full render, inspect a short beauty passage at delivery size with the intended effects and a representative cut, support change or focus move. For a shorter render at delivery quality, register a subject that preserves the production source, placements, intervals and joins.

## Beauty checks

<!-- @reference `IAutoMovieFilmOptics.samples` distinguishes delivery and plain beauty capture from single-sample diagnostics. `IAutoMovieRenderFilmProduction.inspectionCamera` documents the exact pixel audit's scope. -->

Before assembly, inspect and correct the rendered picture of each delivery view in [correction rounds](../../visual-debugging/correction-rounds.md). Judge shutter and lens sampling only in delivery rendering or plain beauty capture. Guide passes and the interactive viewer are diagnostic views. Compare consecutive frames and the played cut where an effect depends on time.

- Check that the finished silhouette serves the adopted look.
- Follow contacts and moving edges for intersections, hidden cues and flicker.
- Check the cut for lost focus, broken shadows or unintended exposure jumps.
- Follow actor and prop state through transitions and sampled shot tails.

The exact camera occlusion audit cannot always judge transmissive glass, cutout foliage or two-sided cloth. Keep each required numeric limit open until a supported check measures it.

## Decoded picture

<!-- @reference [Cinematic 3D Production's quality and delivery guide](https://github.com/Kian-hdr/cinematic-3d-production/blob/7e378347d4f22bdb0e1bab725c377ee8ade388f8/references/quality-and-delivery.md) verifies the decoded output. [three.js color management](https://threejs.org/manual/pages/color-management.html) distinguishes output encoding from scene lighting. -->

Compare drawn and decoded frames at matched times and delivery size on the same display path. Interpret each color encoding before comparing tone. Check thin saturated edges, dark areas and small lettering. Repair the export for defects first visible after decoding.

Use an external renderer only through a verified export that preserves the commissioned shots, controls and effects.

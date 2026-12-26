# Direct film render review

## Preview the cut

<!-- @reference [Cinematic 3D Production](https://github.com/Kian-hdr/cinematic-3d-production): viewport-first guide distinguishes full timed playback from a short native-quality proof. -->

Judge pace, action and framing in fast timed playback (exporting if playback drops frames). Preview an interval with `pnpm run render --draft --subject <name> --from <s> --to <s>`, giving each kept variant its own `--out` and lowering `--size` proportionally or `--fps` if slow; slow-motion drafts leave normal-speed review open.

Expose hidden geometry with `--grid`, `--trail` or `--overlay`, locating spatial defects on [frames](../../visual-debugging/capture.md#times) around decisive actions and joins. Before a full render, inspect one short delivery-size beauty passage covering intended effects and a representative cut, support change or focus move.

## Beauty checks

<!-- @reference `IAutoMovieFilmOptics.samples` distinguishes delivery and plain beauty capture from single-sample diagnostics. `IAutoMovieRenderFilmProduction.inspectionCamera` documents the exact pixel audit's scope. -->

Before assembly, fix each delivery view in [correction rounds](../../visual-debugging/correction-rounds.md). Judge shutter and lens sampling only in delivery rendering or plain beauty capture (guide passes and the interactive viewer are diagnostic), checking consecutive frames and continuous playback for time-dependent effects:

- finished silhouette serves the adopted look
- contacts and moving edges show no intersection, hidden cue or flicker
- focus, shadows and exposure stay consistent across cuts
- actor and prop state hold across transitions and sampled tails

Exact camera occlusion audits may not judge transmissive glass, cutout foliage or two-sided cloth; keep numeric limits open until a supported check measures them.

## Decoded picture

<!-- @reference [Cinematic 3D Production](https://github.com/Kian-hdr/cinematic-3d-production): quality and delivery guide verifies the decoded output. [three.js color management](https://threejs.org/manual/pages/color-management.html) distinguishes output encoding from scene lighting. -->

Compare drawn and decoded frames at matched times and delivery size on the same display path, accounting for color encoding and checking thin saturated edges, darks and small lettering; repair the export for decoding-only defects. Use external renderers only via verified exports preserving shots, controls and effects.

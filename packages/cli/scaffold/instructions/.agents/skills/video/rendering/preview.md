# Direct film render review

## Preview the cut

Judge pace, action and framing in cheap playback of the timed cut, and export it if the page drops frames. Preview an interval with `pnpm run render --draft --subject <name> --from <s> --to <s>`, and give each variant you keep its own `--out`. When a draft draws too slowly, lower its `--size` in the same proportions or its `--fps`. A slow-motion draft does not replace a review at normal speed.

Show hidden relationships with `--grid`, `--trail` or `--overlay`, and find spatial defects on [frames](../../visual-debugging/capture.md#times) around decisive action and joins.

Before a costly full render, inspect a short beauty passage at delivery size with the intended effects and a representative cut or focus move. For a shorter render at delivery quality, register a subject that preserves the production source, placements, intervals and joins.

## Beauty checks

<!-- @reference `IAutoMovieFilmOptics.samples` distinguishes delivery and plain beauty capture from single-sample diagnostics. `IAutoMovieRenderFilmProduction.inspectionCamera` documents the exact pixel audit's scope. -->

Before assembly, inspect and correct the rendered picture of each delivery view in [correction rounds](../../visual-debugging/correction-rounds.md). Judge shutter and lens sampling only in delivery rendering or plain beauty capture, because guide passes and the interactive viewer draw a single sample. Follow contacts, moving edges, focus, shadows, exposure and the state of actors and props through cuts and transitions.

The exact camera occlusion audit cannot always judge transmissive glass, cutout foliage or two-sided cloth. Keep each required numeric limit open until a supported check measures it.

## Decoded picture

Compare drawn and decoded frames at matched times and delivery size on the same display path, each under its own color encoding. Check thin saturated edges, dark areas and small lettering. Repair the export for defects first visible after decoding.

Use an external renderer only through a verified export that preserves the commissioned shots, controls and effects.

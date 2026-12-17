# Playback

## Sample the shot

<!-- @reference AutoMovieMotionHumanPerformance.prepare, pose, prop, time, segments and play. IAutoMovieMotionHumanSegment. -->

Prepare once per staging change. Inspect warnings and resolve errors before using the result's `value` as `film`. Keep the readers from `film.pose(actor.subject)` and `film.prop(carton.subject)`. Give both the film second of the displayed frame, including when seeking across a cut.

Resolve a cue with `film.time` from the action's `anchor` and an event, such as a pickup's `lifted`. Check success and locate that occurrence in `film.segments(actor.subject)`. Measure only inside its played span from `entryTime` to `end`. A cut can remove the lift. An attempted segment cannot witness success.

## Before capture

<!-- @reference CLI doctor alias, production src/subjects.ts and AutoMovieMotionHumanPerformance.prepare. -->

Run `pnpm run check --preflight --subject <id>` on the registered film. This checks frame zero. For a refused reach, use the reported range to move a free mark or add a step toward a fixed one. Recheck the affected joins.

## Watch the passage

<!-- @reference AutoMovieMotionHumanPerformance.play and site. Production acting rhythm checks. -->

Seek to the outcome first. Scrub back through contact and replay at delivery speed. Compare the same instant after each seek. Check foot slide, grip drift and penetration throughout contact. Compare the prop's hold events with the hands actually carrying it.

Watch the cut without overlays. Can the viewer tell what caused the change and who reacted? Compare anticipation, effort and recovery with the studied performance. Recheck the lead-in and aftermath after adding the ensemble.

## Separate cases

<!-- @reference Production director and standalone asset route. -->

For a standalone motion, show entry, action and recovery in its commissioned use. For a catalog case, identify the scene action, inputs and interval it exercises. Record what the case demonstrates and what still needs the full shot.

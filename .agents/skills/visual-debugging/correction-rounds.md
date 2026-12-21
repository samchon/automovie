# Correction rounds

Measure positions, depths, timings and other quantities under the subject skill, then [plan the capture](capture.md#plan). Before editing, inspect the subject and adjacent parts at every required scale, view and time. Record each defect with its cell and conditions. Where `pnpm run check` is configured, run it on the affected target before and after the change over the same bounds.

## Causes

Trace causes through generation, display, shared boundaries and derived outputs. Run every controlled [comparison](comparison.md) the trace needs on one unchanged source, and map each fix to the defects and parts it affects.

Fix the causes under the [workflow](../development/workflow.md#rounds), then judge the assembled subject. Coordinate fixes across owners or report ownership blocks. Require each stage's checks at its handoff, and add a [regression check](../development/repair.md#verification) at the defect's owner when none covers it.

## Comparing again

Repeat the round for all parts, views, times, identities, resolutions and states. Keep it open while any finding or regression is new or unexplained.

When a fix takes several rounds, capture each round with the capture request's `compare` key set to the best earlier round. Keep a round's changes only if its finding outcome, as `IAutoMovieCaptureFindingDiff` defines it, is not `worse` and the stills show nothing worse. Recheck missing finding intervals in the round that lacks coverage. Record every remaining failure with its numbers.

Judge defects that only the stills show by eye under [comparison](comparison.md). Open the current capture before accepting it.

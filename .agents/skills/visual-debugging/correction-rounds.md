# Correction rounds

Before editing, measure the quantities the subject skill names and [capture](capture.md#cells) the subject and adjacent parts at every required scale, view and time. Record each defect with its cell. Where `pnpm run check` is configured, run it on the affected target before and after the change over the same bounds.

Trace causes through generation, display, shared boundaries and derived outputs. Fix them under the [workflow](../development/workflow.md#rounds), and add a [regression check](../development/repair.md#verification) at the defect's owner when none covers it.

## Comparing again

Repeat the round for all parts, views, times and states. Keep it open while any finding or regression is new or unexplained. Open the current capture before accepting it.

When a fix takes several rounds, capture each with the capture request's `compare` key set to the best earlier round. Keep a round's changes only if its finding outcome, as `IAutoMovieCaptureFindingDiff` defines it, is not `worse` and the stills, judged by eye under [comparison](comparison.md), show nothing worse. Record every remaining failure with its numbers.

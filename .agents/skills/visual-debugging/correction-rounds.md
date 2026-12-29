# Correction rounds

Find every defect and prove every cause under the [workflow](../development/workflow.md) before correcting any.

## Finding defects

Before editing, [capture](capture.md#cells) the whole subject and close-ups of each part with its neighbors at every required scale, view, pass and time. Set the request's `round` key to a distinct name for each capture to prevent replacement.

Take the subject skill's measurements. Record each defect with its cell.

Judge against the real subject or recorded design. Defects in reference models or prior versions still count.

## Proving causes

Trace defects through generation, display, shared boundaries and derived outputs. Test each suspected cause separately.

1. Vary one factor such as mesh spacing, an adjacent part, a formula term, a motion key or a light.
2. Draw the result beside an unchanged control in the [same cell](comparison.md#matched-cells).
3. Confirm the changed value reached the affected part. A changed defect shows a contribution under those conditions.
4. If the defect persists unchanged, check whether another cause masks the effect. Exclude a factor only where the comparison could reveal its effect.
5. Undo the trial change.

Trace contributing factors to the value or logic to correct.

## Correcting

Once all causes are confirmed, fix them together and add a [regression check](../development/repair.md#verification) at each owner lacking coverage.

## Comparing again

<!-- @reference IAutoMovieCaptureFindingDiff defines outcomes over errors only and reports missing diagnostics separately. -->

Remeasure and recapture the same cells for the whole batch. Set the request's `compare` key to the best earlier matched round. Open each current still beside its match from that round.

For new subjects without earlier rounds, judge the first capture against the design and retain it for comparison.

Read the comparison outcome and every finding. Check warnings individually because only errors determine the outcome. Recheck unmatched intervals in the round missing coverage. If either round lacks diagnostics, report the findings comparison as unverified.

If the outcome is `worse` or stills show any regression, undo the batch and prove causes again. Record remaining and new defects with measurements for the next round.

Send defects to their owners. Withhold acceptance until the assembled result passes every required check, including other owners' checks.

# Correction rounds

Find every defect and prove every cause under the [workflow](../development/workflow.md) before correcting any.

## Finding defects

[Capture](capture.md#cells) the subject as a whole and each of its parts close up with the adjacent parts, at every required scale, view, pass and time. Name each capture with the capture request's `round` key, because the next capture replaces an unnamed one. Measure the quantities the subject skill names. Record each defect with its cell.

Judge the subject by the real thing or the recorded design it represents. A defect stays a defect when a reference model or an earlier version shows it too.

## Proving causes

Trace each defect through generation, display, shared boundaries and derived outputs. For each suspected cause:

1. Change one factor alone, such as the mesh spacing, a neighboring part, a term of a formula, a key of the motion or a light.
2. Draw the result beside an unchanged control in the [same cell](comparison.md#matched-cells).
3. If the defect stays the same, rule the factor out. If it changes, the factor takes part in the cause.
4. Undo the change.

Narrow the factors that take part down to the value or logic to correct.

## Correcting

Fix the round's findings together by cause after confirming every cause, and add a [regression check](../development/repair.md#verification) at each owner when none covers it.

## Comparing again

Measure and capture the same cells again, for all parts, views, times and states, with the request's `compare` key set to the best earlier round. Open every current capture beside its earlier one.

Keep the round's changes only if its finding outcome, as `IAutoMovieCaptureFindingDiff` defines it, is not `worse` and the stills, judged by eye under [comparison](comparison.md), show nothing worse. Otherwise undo them and prove the causes again.

Record every defect that remains or appeared, with its numbers, and take it into the next round. Continue until none remains but those whose cause another owner has received.

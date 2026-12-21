# Encode time

Request segments, keys, evaluation times and rebasing from the compiler, and check its plan against the rules below. Exchange never chooses substitute samples, rebases a segment or changes an authored boundary.

## Keep key times exact

Check that the plan rebases each segment to its own start before conversion. Check that encoded times strictly increase. Require a split segment or a refusal for a remaining collision. Never perturb a time to force order.

## Own each discontinuity

Evaluate before, at and after each declared boundary with the exact supplied second. Give a jump's value to the right side. Encode a jump only at a time float32 represents exactly. Otherwise require a segment rebased to the boundary, or refuse.

## Keep cubic keys exact

Refuse a cubic track that breaks the [`CUBICSPLINE` guarantee](../../../docs/export.md#choose-a-clock) and ask for a sampled evaluator with an error budget.

## Refine a sampled curve

Probe each interval at its quarter points as well as its midpoint. A curve that crosses its chord at the midpoint hides an error on each side.

When rounding moves a key time, compare the encoded curve with the evaluator at both the source and the encoded times.

After encoding every channel, replay each curve at the instants sampled for the others. Include those residuals in the reported maximum.

## Keep the rotation arc

Check every interpolated rotation under the [half-turn rule](../../../docs/export.md#choose-a-clock), and ask for an intermediate key on the intended arc on refusal.

## Check the recipient clock

Verify key times and poses in each recipient under [its frame mapping](../../../docs/export.md#deliver-a-hard-cut-production).

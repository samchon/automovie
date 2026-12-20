# Encode time

Request segments, keys and evaluation times from the compiler. Encode them and return decoded values to the same service for refinement or refusal. Check the resulting plan against the following requirements. Exchange never chooses substitute samples or changes an authored boundary.

## Keep key times exact

A float32 time keeps 24 significant bits, so resolution falls with magnitude. At 3600 s a microsecond rounds away. At 2^20 s the spacing is 0.125 s, coarser than one 24000/1001 frame.

Rebase each segment to its own start before conversion. Check that encoded times strictly increase. Split the segment or refuse a remaining collision. Never perturb a time to force order.

## Own each discontinuity

Evaluate before, at and after each declared boundary with the exact supplied second. Give a jump's value to the right side. Encode a jump only at a time float32 represents exactly. Otherwise rebase a segment to the boundary or refuse.

A production may omit an inexact final step key that repeats the held value, because its timeline keeps the exact duration.

## Keep cubic keys exact

Encode a cubic track only when float32 represents its times, values and tangents exactly. Otherwise refuse it and ask for a sampled evaluator with an error budget.

## Refine a sampled curve

Probe each interval at its quarter points as well as its midpoint. A curve that crosses its chord at the midpoint hides an error on each side.

When rounding moves a key time, compare the encoded curve with the evaluator at both the source and the encoded times. Never compare it with a chord between samples.

After encoding every channel, replay each curve at the instants sampled for the others. Include those residuals in the reported maximum.

## Keep the rotation arc

Two arcs are equally short at a half-turn. For every interpolated rotation, compare the sign of consecutive quaternion dot products before and after rounding the components. Refuse a zero or a sign change. Ask for an intermediate key on the intended arc.

## Check the recipient clock

A recipient can place imported keys with a different seconds-to-frames mapping than its playback. Verify key times and poses in each recipient before relying on synchronization.

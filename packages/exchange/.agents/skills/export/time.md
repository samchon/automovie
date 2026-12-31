# Encode time

Use the compiler's segments, keys, evaluation times and rebasing. Never choose samples or move an authored boundary. See the [clock guide](../../../docs/export.md#choose-a-clock) for examples.

## Clock selection

Select the evaluation on the request and provide a matching generation. Model and selection evaluations accept rest, snapshot or named clips, and a scene accepts rest, snapshot or named clips. A production accepts one frame or a range with an exact rational output clock. Snapshots use seconds on a bound evaluation. Clip spans include the terminal sample. Give repeated spans of one clip distinct output names. Production frames count from zero and ranges exclude the end frame. Supply segments that cover the requested output interval, each clipped to it. Give a staged node a pose or a motion. Keep camera, light and placement IDs unique across the scene, including generated joint addresses.

For timed delivery, supply the bound clip's `channels` and `sample(seconds, side)`. Resolve constraints, attachments and retiming before exposing the final local translations, rotations, scales, morph weights or optical properties. Use structured paths from the report to address the selected hierarchy. A joint accepts translation and rotation. A scale on it is left out with a finding because it would also stretch what hangs from it. A snapshot writes the evaluated pose directly on nodes, which bakes `animation`.

Declare every change of law and mandatory verification time in the channel's `times`. At each such time and at the clipped endpoints, return the actual value for `at` and the corresponding one-sided limits for `before` and `after`. Use the exact supplied second for all three. For a clip with `n` distinct boundaries including both endpoints, reserve `3n - 2` evaluations for these checks. A posed comparison of changed influences also checks each intervening midpoint, adding `n - 1` evaluations. Adaptive channels can reuse those samples. Cubic derivatives and further refinement also count. One snapshot costs one evaluation. `limits.samples` stops an export that needs more, over all occurrences together. Omit it unless the evaluator is costly.

| Interpolation | Source guarantee |
| --- | --- |
| `LINEAR` | Interpolate vectors linearly and rotations along the shortest spherical arc. Add an intermediate orientation for a half-turn or if float32 rounding changes which arc is shortest. |
| `STEP` | Hold each value up to the next key. The value at a jump owns the right side. A jump whose time float32 cannot hold moves to the nearest instant, with a finding. |
| `CUBICSPLINE` | Supply Hermite translations, rotations, scales or morph weights with incoming and outgoing derivatives per clip second after retiming. A rotation is the polynomial of its four numbers divided by its length. A time, value or rate that float32 rounds is a finding. |
| `sampled` | Give a continuous evaluator and a `surfaceTolerance`, or a sampled animation budget for each local metric, and permit baking. Sampled error cannot certify the whole interval. |

At a half-turn two spherical arcs are equally short. Compare the sign of the unit quaternion dot product before and after rounding the components to float32. Zero and a sign change are findings, and the file holds the arc of the rounded components. The dot product itself uses JavaScript number precision. A reader that rounds each product or accumulates in another order can still choose a different arc near zero. Supply a key on the intended path and inspect intermediate orientations in the recipient.

At a jump, encode the right-hand limit at the jump time. Never shift a time to force key order.

If keys collide, a jump time has no exact float32 representation or a track violates its `CUBICSPLINE` guarantee, encode the nearest form the format supports and [report the difference](outcome.md).

Probe each sampled interval at one quarter, one half and three quarters.

Check every interpolated rotation. Apply the half-turn rule to shortest-arc interpolation. Allow `CUBICSPLINE` rotations beyond a half-turn. Report undefined orientation wherever a cubic quaternion curve reaches zero.

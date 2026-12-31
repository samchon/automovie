# Encode time

Use the compiler's segments, keys, evaluation times and rebasing. Never choose samples or move an authored boundary, and apply the [clock rules](../../../docs/export.md#choose-a-clock) to each track.

At a jump, encode the right-hand limit at the jump time. Never shift a time to force key order.

If keys collide, a jump time has no exact float32 representation or a track violates its `CUBICSPLINE` guarantee, encode the nearest form the format supports and [report the difference](outcome.md).

Probe each sampled interval at one quarter, one half and three quarters.

Check every interpolated rotation. Apply the half-turn rule to shortest-arc interpolation. Allow `CUBICSPLINE` rotations beyond a half-turn. Report undefined orientation wherever a cubic quaternion curve reaches zero.

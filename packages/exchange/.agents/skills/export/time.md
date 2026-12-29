# Encode time

Use the compiler's segments, keys, evaluation times and rebasing. Keep authored boundaries fixed and apply the [clock rules](../../../docs/export.md#choose-a-clock) to each track.

At a jump, encode the right-hand limit at the jump time. Never shift a time to force key order.

If keys collide, a jump time has no exact float32 representation or a track violates its `CUBICSPLINE` guarantee, encode the nearest form the format supports and [report the difference](outcome.md).

Probe each sampled interval at one quarter, one half and three quarters. A curve can cross its chord at the midpoint.

Check every interpolated rotation. Apply the half-turn rule to shortest-arc interpolation. A `CUBICSPLINE` rotation may exceed a half-turn. Report a cubic quaternion curve that reaches zero, where it has no orientation.

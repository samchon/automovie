# src/motion/IAutoMovieMotionHumanPreparedCurve.ts#IAutoMovieMotionHumanPreparedCurve

## @evidence contracts/development/common.md#meaningful-documentation

Key times are action seconds. The coefficients use powers of seconds from their span's first key. A directly encoded minimum-jerk root curve identifies consecutive position cells bounded by stops. A scalar stop curve stores the exact scalar value at each key so it can hold or approach an admitted mechanical angle without rounding outside its range.

## @evidence contracts/development/design.md#principled-representation

The curve preparer provides increasing times and coefficients in span order. The direct root producer uses the root marker when every key is a stop. It encodes each pair's displacement as the three moving powers of the minimum-jerk quintic. A scalar stop curve has at least two keys and one exact value per time, supplied by the producer that admitted the stops. Its reader evaluates the bounded minimum-jerk share between each pair of stops.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Pose channels use the same coefficient representation. The root marker lets the display verifier identify the eligible consecutive cells from the playback data. Articulation producers add exact scalar values on the existing key clock, which also gives placed drives their ownership interval.

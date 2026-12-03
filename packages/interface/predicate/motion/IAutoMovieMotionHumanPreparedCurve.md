# src/motion/IAutoMovieMotionHumanPreparedCurve.ts#IAutoMovieMotionHumanPreparedCurve

## @evidence contracts/development/common.md#meaningful-documentation

Key times are action seconds. The local polynomial values use the track's units. A bounded scalar additionally records its exact stop values in those units.

## @evidence contracts/development/design.md#principled-representation

A bounded stop curve is scalar and has two stops. Its producer admits the keys before recording their endpoint values. Time placement preserves the values while remapping the key seconds. Its reader uses a bounded rest-to-rest share and returns authored holds.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The stop values belong to the prepared curve so the same data can place and replay without refitting. The fastener drives use them where rounded polynomial evaluation could cross a declared articulation stop. Other scalar, vector and rotation curves retain their existing readers.

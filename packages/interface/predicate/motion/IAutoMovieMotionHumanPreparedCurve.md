# src/motion/IAutoMovieMotionHumanPreparedCurve.ts#IAutoMovieMotionHumanPreparedCurve

## @evidence contracts/development/common.md#meaningful-documentation

The declaration specifies the key clock, coefficient order and units, and the separate quaternion origins used by rotation segments.

## @evidence contracts/development/design.md#principled-representation

One degree sets the coefficient stride for all segments. A vector has three lanes, and a rotation has three rotation-vector lanes from its four-component origin. The producer writes increasing key times and pads lower-degree segments to the curve's degree.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Reach strike uses degree six for the integral of its quintic speed rise and fall. The evaluator, retimer and travel bounds read the same local power basis. [SciPy PPoly local power basis](https://github.com/scipy/scipy/blob/e29dcb65a2040f04819b426a04b60d44a8f69c04/scipy/interpolate/_interpolate.py)

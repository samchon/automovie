# src/motion/IAutoMovieMotionHumanObjectOver.ts#IAutoMovieMotionHumanObjectOver

## @evidence contracts/development/common.md#meaningful-documentation

The admitted point's signed height is measured along the face normal. Its distance to the outline boundary is nonnegative. Both use metres.

## @evidence contracts/development/design.md#principled-representation

Only a point inside or on the boundary reaches this result. The shared validation envelope owns the success discriminator.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Both coordinates come from the same supporting-face sample and need no additional pose read.

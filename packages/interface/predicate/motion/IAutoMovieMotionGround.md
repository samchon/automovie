# src/motion/IAutoMovieMotionGround.ts#IAutoMovieMotionGround

## @evidence contracts/development/common.md#meaningful-documentation

States what the height field is, its frame and unit, which kernels read it and why it may be a closed form, a terrain lookup or a sea surface.

## @evidence contracts/development/design.md#principled-representation

A height under a plan position is the one reading every planting, fitting and floating kernel needs from a surface.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One callback, read only where a kernel needs it, so no grid or mesh is imposed on the caller.

# src/motion/IAutoMovieMotionGround.ts#IAutoMovieMotionGround.height

## @evidence contracts/development/common.md#meaningful-documentation

Names the height under a world plan position, its unit and direction, and each coordinate's frame and unit.

# src/motion/IAutoMovieMotionSupport.ts#IAutoMovieMotionSupport

## @evidence contracts/development/common.md#meaningful-documentation

States what static support covers, which engine owner reads it and the margin's source.

## @evidence contracts/development/design.md#principled-representation

Point masses and results that either carry them or name why they cannot be formed are all the support readings exchange.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The link bodies are the entity contract's; this namespace adds only the point mass and its results.

# src/motion/IAutoMovieMotionSupport.ts#IAutoMovieMotionSupport.IMass

## @evidence contracts/development/common.md#meaningful-documentation

Describes a point mass or the total of several.

## @evidence contracts/development/design.md#principled-representation

A mass at a centre is the whole of what a centre-of-mass sum reads and returns.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One record serves a body's mass and the total.

# src/motion/IAutoMovieMotionSupport.ts#IAutoMovieMotionSupport.IMass.mass

## @evidence contracts/development/common.md#meaningful-documentation

Names the mass, its unit and that it is positive.

# src/motion/IAutoMovieMotionSupport.ts#IAutoMovieMotionSupport.IMass.centre

## @evidence contracts/development/common.md#meaningful-documentation

Names the centre, its frame and unit.

# src/motion/IAutoMovieMotionSupport.ts#IAutoMovieMotionSupport.ISuccess

## @evidence contracts/development/common.md#meaningful-documentation

Describes placed point masses or their total.

## @evidence contracts/development/design.md#principled-representation

A success discriminant generic over its value.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One generic result serves the masses and the centre.

# src/motion/IAutoMovieMotionSupport.ts#IAutoMovieMotionSupport.ISuccess.success

## @evidence contracts/development/common.md#meaningful-documentation

Names the discriminator.

# src/motion/IAutoMovieMotionSupport.ts#IAutoMovieMotionSupport.ISuccess.value

## @evidence contracts/development/common.md#meaningful-documentation

Names the world point masses or the total at its centre.

# src/motion/IAutoMovieMotionSupport.ts#IAutoMovieMotionSupport.IFailure

## @evidence contracts/development/common.md#meaningful-documentation

Describes masses or a centre that cannot be formed.

## @evidence contracts/development/design.md#principled-representation

A failure discriminant with the broken condition.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It carries only the discriminant and the reason.

# src/motion/IAutoMovieMotionSupport.ts#IAutoMovieMotionSupport.IFailure.success

## @evidence contracts/development/common.md#meaningful-documentation

Names the discriminator.

# src/motion/IAutoMovieMotionSupport.ts#IAutoMovieMotionSupport.IFailure.reason

## @evidence contracts/development/common.md#meaningful-documentation

Names which condition the bodies break.

# src/motion/IAutoMovieMotionHumanLimits.ts#IAutoMovieMotionHumanLimits

## @evidence contracts/development/design.md#principled-representation

A body's ranges are one record by bone, so every fit and every check reads one source; a bone absent from it is free, which keeps the record to the joints that are bounded.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One field.

# src/motion/IAutoMovieMotionHumanLimits.ts#IAutoMovieMotionHumanLimits.IJoint

## @evidence contracts/development/design.md#principled-representation

A joint's range is an interval on each of its three clinical axes, flexion, abduction and twist, the decomposition the swing-twist limit and the clinical tables share; a hinge locks the axes it lacks.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Three intervals.

# src/motion/IAutoMovieMotionHumanLimits.ts#IAutoMovieMotionHumanLimits.IRange

## @evidence contracts/development/design.md#principled-representation

An interval in degrees; a locked axis has equal ends and a free one infinite ends, so every axis has the same shape.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two numbers.

# src/motion/IAutoMovieMotionHumanLimits.ts#IAutoMovieMotionHumanLimits.INarrow

## @evidence contracts/development/design.md#principled-representation

A narrowing is a partial set of joint ranges over a window of the act's instants, so a cast or a sleeve applies only while it is worn and every fit in that window measures against it.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The phases, the narrowed ranges and the two instants.

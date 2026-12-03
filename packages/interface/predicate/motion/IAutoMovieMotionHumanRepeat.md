# src/motion/IAutoMovieMotionHumanRepeat.ts#IAutoMovieMotionHumanRepeat.ILength

## @evidence contracts/development/common.md#meaningful-documentation

Authored cycle seconds take precedence over pace. Without cycle seconds the stroke and its effector supply the excursion and pace is in metres per second.

## @evidence contracts/development/design.md#principled-representation

The command admits a positive whole count. A paced stroke needs measurable travel and positive speed. An authored cycle period gives a duration for the caller's clock to admit.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The stroke length contract supports both authored timing and measured timing while retaining the same repetition count and stroke types.

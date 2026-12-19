# src/primitives/legged/quadruped/AutoMovieMotionLegged.ts#AutoMovieMotionLegged.pose

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a literal legged-pose movement declaration carrying keyed postures, reaches and shakes over planted feet; the compiler fits the posed entity.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Returns type leggedPose with the authored pose props spread untouched, evaluating no joint or balance value.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionLegged.pose` keeps its promise: Returns a literal legged-pose movement declaration carrying keyed postures, reaches and shakes over planted feet; the compiler fits the posed entity. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.

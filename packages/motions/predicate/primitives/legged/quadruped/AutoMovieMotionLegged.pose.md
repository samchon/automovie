# src/primitives/legged/quadruped/AutoMovieMotionLegged.ts#AutoMovieMotionLegged.pose

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a literal legged-pose movement declaration carrying keyed postures, reaches and shakes over planted feet; the compiler fits the posed entity.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Returns type leggedPose with the authored pose props spread untouched, evaluating no joint or balance value.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionLegged.pose: Returns a literal legged-pose movement declaration carrying keyed postures, reaches and shakes over planted feet; the compiler fits the posed entity. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.test.ts` ("legged pose compiles authored keys on the horse rig") exercises `AutoMovieMotionLegged.pose` directly and asserts that legged pose compiles authored keys on the horse rig.

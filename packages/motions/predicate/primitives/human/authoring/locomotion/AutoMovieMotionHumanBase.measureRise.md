# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.measureRise

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares the length of a phase of a bound rise as an operation-length reference naming the standUp operation and optional start and end events, which the Motion compiler resolves.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function constructs the literal operation length object by spreading the span beside the operation and calls no helper or arithmetic.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"seating, kneeling, rising, support and floor-transition builders declare valid operations"` in `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts` calls `AutoMovieMotionHumanBase.measureRise`, checks the emitted declaration, and admits it through `AutoMovieCompiler.motion.program`.

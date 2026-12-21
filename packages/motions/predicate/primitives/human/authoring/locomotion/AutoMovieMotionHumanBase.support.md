# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.support

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares body weight borne on any parts over authored windows, returning either a stanceSupport operation when stances are given or a support operation with contacts and keys, for the Motion compiler to solve.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The primitive passes through either named stances or explicit contacts for the compiler to place.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"seating, kneeling, rising, support and floor-transition builders declare valid operations"` in `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts` calls `AutoMovieMotionHumanBase.support`, checks the emitted declaration, and admits it through `AutoMovieCompiler.motion.program`.

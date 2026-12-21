# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.lie

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a base that stays lying as entered on whichever side, returning the lie part declaration for the Motion compiler to keep.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It returns the literal lie operation with no fields and calls no helper or body reader; the compiler holds the entered lying posture.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"seating, kneeling, rising, support and floor-transition builders declare valid operations"` in `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts` calls `AutoMovieMotionHumanBase.lie`, checks the emitted declaration, and admits it through `AutoMovieCompiler.motion.program`.

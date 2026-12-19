# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.scoot

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares shifting along a fixed seat over planted feet as a scoot operation with the authored instants, distance and direction side, leaving the seated adjustment to the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body emits the literal scoot declaration with the supplied props unchanged and calls no helper or seat geometry check; the compiler solves the shift.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.scoot declares: It declares shifting along a fixed seat over planted feet as a scoot operation with the authored instants, distance and direction side, leaving the seated adjustment to the Motion compiler. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.

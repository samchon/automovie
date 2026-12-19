# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.standUp

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares standing up from a fixed seat over the feet while keeping heading as a standUp operation with authored instants and hand pushes for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It returns the literal standUp declaration carrying the caller's props unchanged and calls no helper or rise calculation; the compiler solves the rise.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.standUp declares: It declares standing up from a fixed seat over the feet while keeping heading as a standUp operation with authored instants and hand pushes for the Motion compiler. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.

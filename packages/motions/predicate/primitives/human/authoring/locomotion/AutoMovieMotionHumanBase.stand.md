# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.stand

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares quiet standing over the entered feet with settling, sway and optional surface as a stand part carrying the authored sway, signing side and surface to the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body returns the literal stand operation with the supplied props or an empty default and calls no helper; settling and sway are computed by the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.stand declares: It declares quiet standing over the entered feet with settling, sway and optional surface as a stand part carrying the authored sway, signing side and surface to the Motion compiler. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.

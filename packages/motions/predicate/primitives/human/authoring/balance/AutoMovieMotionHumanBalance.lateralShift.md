# src/primitives/human/authoring/balance/AutoMovieMotionHumanBalance.ts#AutoMovieMotionHumanBalance.lateralShift

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a lateral weight shift as a trunkLean operation aimed along the performer's heading with the authored signed distance and window, leaving the pose and centre of mass to the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function only separates the authored window fields from the shift distance and builds the literal trunkLean operation with the fixed heading direction; it calls no helper and performs no body or balance arithmetic.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBalance.lateralShift declares: It declares a lateral weight shift as a trunkLean operation aimed along the performer's heading with the authored signed distance and window, leaving the pose and centre of mass to the Motion compiler. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.

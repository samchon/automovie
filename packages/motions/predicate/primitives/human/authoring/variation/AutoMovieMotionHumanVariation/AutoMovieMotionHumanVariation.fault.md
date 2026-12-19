# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.fault

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanQuantityFault declaration { type: "fault", ...props } naming a discipline or skill fault quantity; the Motion compiler settles the fault strength.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.fault copies its props into the literal fault quantity declaration and calls no helper or calculation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanVariation.fault declares: Returns the IAutoMovieMotionHumanQuantityFault declaration { type: "fault", ...props } naming a discipline or skill fault quantity; the Motion compiler settles the fault strength. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.

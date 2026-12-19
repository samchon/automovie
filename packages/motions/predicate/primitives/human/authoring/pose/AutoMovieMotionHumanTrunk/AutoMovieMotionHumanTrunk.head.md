# src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.head

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanPartTrunkHead declaration { type: "trunkHead", props } with the authored head point contact and instants; the Motion compiler places the head on its goal.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanTrunk.head constructs only that literal trunkHead declaration from props and calls no helper or head placement calculation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanTrunk.head declares: Returns the IAutoMovieMotionHumanPartTrunkHead declaration { type: "trunkHead", props } with the authored head point contact and instants; the Motion compiler places the head on its goal. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.

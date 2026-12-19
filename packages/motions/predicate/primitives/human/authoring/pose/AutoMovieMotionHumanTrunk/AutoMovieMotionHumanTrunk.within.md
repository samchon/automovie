# src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.within

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares the least forward trunk hinge keeping the act's goals within reach through src/internal/motion-compiler/reach/trunk/prepareTrunkWithinReach.ts#prepareTrunkWithinReach; the Motion compiler computes the lean.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanTrunk.within delegates directly to the Motion compiler's prepareTrunkWithinReach service and returns its prepared part or refusal.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanTrunk.within declares: Prepares the least forward trunk hinge keeping the act's goals within reach through src/internal/motion-compiler/reach/trunk/prepareTrunkWithinReach.ts#prepareTrunkWithinReach; the Motion compiler computes the lean. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.

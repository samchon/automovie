# src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.turn

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanPartTrunkTurn declaration { type: "trunkTurn", props } or prepares it through src/internal/motion-compiler/reach/trunk/prepareTrunkTurn.ts#prepareTrunkTurn; the Motion compiler turns the trunk.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanTrunk.turn chooses the literal trunkTurn declaration or the Motion compiler's prepareTrunkTurn service and computes no twist, head retention or target turn itself.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanTrunk.turn declares: Returns an IAutoMovieMotionHumanPartTrunkTurn declaration { type: "trunkTurn", props } or prepares it through src/internal/motion-compiler/reach/trunk/prepareTrunkTurn.ts#prepareTrunkTurn; the Motion compiler turns the trunk. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.

# src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.turn

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanPartTrunkTurn declaration { type: "trunkTurn", props } or prepares it through src/internal/motion-compiler/reach/trunk/prepareTrunkTurn.ts#prepareTrunkTurn; the Motion compiler turns the trunk.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanTrunk.turn chooses the literal trunkTurn declaration or the Motion compiler's prepareTrunkTurn service and computes no twist, head retention or target turn itself.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanTrunk.turn declares: Prepares a trunk yaw turn over a phase clock with optional righting, refusing excessive yaw. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.test.ts ("turn twists the spine, keeps the head facing with righting, and refuses an excessive yaw") prepares a 30-degree yaw turn, evaluates the displayed joints and checks the spine, chest, neck and head twist sums to 30 at the peak with zero start and recovered root, checks righting changes the neck and head counter-rotation, and checks 150 degrees refuses at parameter by.degrees.

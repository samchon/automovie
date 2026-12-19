# src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.bow

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanPartTrunkLean declaration with forward heading and hips share, converting the authored backward travel into the declared negative shift; the Motion compiler leans the trunk.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanTrunk.bow only maps its props into the literal trunkLean declaration and negates the authored back distance; it computes no bow pose or balance and reaches no helper.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanTrunk.bow declares: Returns an IAutoMovieMotionHumanPartTrunkLean declaration with forward heading and hips share, converting the authored backward travel into the declared negative shift; the Motion compiler leans the trunk. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.test.ts ("bow pitches the trunk forward from the hips with the authored back shift and recovers") compiles bow through the public compiler, checks the displayed head moves forward and down from the hips while the feet stay planted, checks the root and head recover by the end, checks the back option shifts the hips behind the facing, and checks repeated declarations match.

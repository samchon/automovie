# src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.bow

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanPartTrunkLean declaration with forward heading and hips share, converting the authored backward travel into the declared negative shift; the Motion compiler leans the trunk.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanTrunk.bow only maps its props into the literal trunkLean declaration and negates the authored back distance; it computes no bow pose or balance and reaches no helper.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanTrunk.bow declares: Returns an IAutoMovieMotionHumanPartTrunkLean declaration with forward heading and hips share, converting the authored backward travel into the declared negative shift; the Motion compiler leans the trunk. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.

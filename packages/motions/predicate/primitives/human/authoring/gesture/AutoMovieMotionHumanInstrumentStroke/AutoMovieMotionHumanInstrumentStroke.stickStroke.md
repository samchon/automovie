# src/primitives/human/authoring/gesture/AutoMovieMotionHumanInstrumentStroke.ts#AutoMovieMotionHumanInstrumentStroke.stickStroke

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the timed stick-stroke operation and clock from src/internal/percussion-strokes/declareHumanStickStroke.ts#declareHumanStickStroke for the authored surface and raised height; the Motion compiler solves the arm.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanInstrumentStroke.stickStroke forwards to declareHumanStickStroke, a declaration builder that names the face site, raised proportional frame and transport phases without evaluating any trajectory.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanInstrumentStroke.stickStroke declares: Returns the timed stick-stroke operation and clock from src/internal/percussion-strokes/declareHumanStickStroke.ts#declareHumanStickStroke for the authored hand, stick, surface and raised height, and the Motion compiler solves the arm. The public SDK test packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanInstrumentStroke.test.ts ("stickStroke times raise, ready, contact and recovery and carries the hand and raised height") calls stickStroke for right and left hands with fixed and range heights, checks the raise, ready, contact1 and recover phases, the reach-arm side operation with goal stages ready, contact1 and recover, contact touch, a raised proportional height above the drum surface resolved from the fixed height or skill range, and repeated right-hand calls match.

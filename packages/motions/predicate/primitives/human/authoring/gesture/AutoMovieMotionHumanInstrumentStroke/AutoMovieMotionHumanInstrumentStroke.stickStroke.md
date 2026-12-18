# src/primitives/human/authoring/gesture/AutoMovieMotionHumanInstrumentStroke.ts#AutoMovieMotionHumanInstrumentStroke.stickStroke

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the timed stick-stroke operation and clock from src/internal/percussion-strokes/declareHumanStickStroke.ts#declareHumanStickStroke for the authored surface and raised height; the Motion compiler solves the arm.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanInstrumentStroke.stickStroke forwards to declareHumanStickStroke, a declaration builder that names the face site, raised proportional frame and transport phases without evaluating any trajectory.

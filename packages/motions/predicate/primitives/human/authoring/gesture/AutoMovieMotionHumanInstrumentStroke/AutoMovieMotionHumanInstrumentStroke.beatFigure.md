# src/primitives/human/authoring/gesture/AutoMovieMotionHumanInstrumentStroke.ts#AutoMovieMotionHumanInstrumentStroke.beatFigure

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the timed baton operation and clock declared by src/internal/conducting/declareHumanBeatFigure.ts#declareHumanBeatFigure from authored ictuses, bars and beat source; the Motion compiler traces the tip on its beats.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanInstrumentStroke.beatFigure forwards to declareHumanBeatFigure, which builds beat phases, trace paths and rebound data from HUMAN_BEAT_FIGURE_HALF/RISE citations and the caller's ictus coordinates without solving motion.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanInstrumentStroke.beatFigure declares: Returns the timed baton operation and clock declared by src/internal/conducting/declareHumanBeatFigure.ts#declareHumanBeatFigure from authored ictuses, bars and beat source; the Motion compiler traces the tip on its beats. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.

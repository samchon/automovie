# src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.pause

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the named pause seconds none, brief, beat or long from src/internal/phase-clock/readHumanPhasePause.ts#readHumanPhasePause by selecting the cited HUMAN_TIMING_PAUSES value.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPhases.pause delegates to readHumanPhasePause, a constant table lookup over the four authored pause names with no calculation on motion.

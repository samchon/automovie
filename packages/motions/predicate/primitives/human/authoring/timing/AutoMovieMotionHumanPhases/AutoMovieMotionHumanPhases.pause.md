# src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.pause

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the named pause seconds none, brief, beat or long from src/internal/phase-clock/readHumanPhasePause.ts#readHumanPhasePause by selecting the cited HUMAN_TIMING_PAUSES value.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPhases.pause delegates to readHumanPhasePause, a constant table lookup over the four authored pause names with no calculation on motion.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPhases.pause returns the named none, brief, beat or long pause seconds. The public SDK test 'reads the elapsed span between named instants and the named pauses' in packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.test.ts verifies none is zero, every pause is finite and nonnegative, the order is strictly increasing and the lookup is repeatable.

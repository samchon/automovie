# src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.pause

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the named pause seconds none, brief, beat or long from src/internal/phase-clock/readHumanPhasePause.ts#readHumanPhasePause by selecting the cited HUMAN_TIMING_PAUSES value.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPhases.pause delegates to readHumanPhasePause, a constant table lookup over the four authored pause names with no calculation on motion.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPhases.pause names how long a performer pauses. The public SDK test packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.test.ts ("span reads the signed seconds between two instants of a clock, and pause names increasing seconds") asserts none is 0 s, none, brief, beat and long strictly increase, and brief reads the same on every call; "sequenceResult declares named phases whose compiled clock keeps fixed phases and scales moving and still phases by the manner" uses pause("beat") as a still phase's length and asserts pace 2 halves it on the compiled clock.

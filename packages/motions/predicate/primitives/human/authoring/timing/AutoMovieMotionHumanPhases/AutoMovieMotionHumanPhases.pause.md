# src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.pause

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the named pause seconds none, brief, beat or long from src/internal/phase-clock/readHumanPhasePause.ts#readHumanPhasePause by selecting the cited HUMAN_TIMING_PAUSES value.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPhases.pause delegates to readHumanPhasePause, a constant table lookup over the four authored pause names with no calculation on motion.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPhases.pause declares: Returns the named pause seconds none, brief, beat or long from src/internal/phase-clock/readHumanPhasePause.ts#readHumanPhasePause by selecting the cited HUMAN_TIMING_PAUSES value. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.

# src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.beatSequence

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns a declared IAutoMovieMotionHumanPhases.IBeatSequenceTiming from src/internal/beat-clock/declareHumanBeatSequence.ts#declareHumanBeatSequence or prepares the timed sequence through src/internal/beat-clock/prepareHumanBeatSequence.ts#prepareHumanBeatSequence for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPhases.beatSequence uses declareHumanBeatSequence to name beat phases and prepareHumanBeatSequence to time them through the compiler-owned phase-clock sequence result and readHumanBeatTimes beat reader; these are declaration and timing-service paths, with no pose or path solver.

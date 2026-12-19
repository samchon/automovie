# src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.of

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns a reach sequence timing declaration from src/internal/phase-clock/declareHumanReachPhases.ts#declareHumanReachPhases or prepares the timed clock through src/internal/phase-clock/prepareAuthoredHumanPhase.ts#prepareAuthoredHumanPhase for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPhases.of delegates to the phase-clock timing engine: declareHumanReachPhases emits literal ready/stroke/contact/release phases, while prepareAuthoredHumanPhase uses compiler-shared preparePhaseTiming, readMotionManner and readAuthoredHumanPhases to lay out the clock; no pose, path or solver runs on this primitive's call path.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPhases.of declares: Returns a reach sequence timing declaration from src/internal/phase-clock/declareHumanReachPhases.ts#declareHumanReachPhases or prepares the timed clock through src/internal/phase-clock/prepareAuthoredHumanPhase.ts#prepareAuthoredHumanPhase for the Motion No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.

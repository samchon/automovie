# src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.repeat

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns repeated leg declarations and keys from src/internal/phase-clock/declareRepeatedHumanPhases.ts#declareRepeatedHumanPhases or prepares them through src/internal/phase-clock/repeatHumanPhases.ts#repeatHumanPhases for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPhases.repeat delegates to declareRepeatedHumanPhases for phase and key naming or to repeatHumanPhases, which validates count and hold and times the declared sequence through compiler-owned prepareAuthoredHumanPhaseSequenceResult while keeping advancing keys; no motion solve or retiming is performed here.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPhases.repeat declares or prepares numbered repeated phase legs with advancing keys and fixed or stationary steps. The public SDK test 'declares and prepares numbered repeated legs, keeping only advancing keys and refusing impossible counts' in packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.test.ts verifies emitted keys and prepared times, the occurrence-bound form, and refusals at the count and hold paths.

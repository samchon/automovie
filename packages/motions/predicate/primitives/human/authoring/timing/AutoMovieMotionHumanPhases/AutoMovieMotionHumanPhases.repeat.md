# src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.repeat

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns repeated leg declarations and keys from src/internal/phase-clock/declareRepeatedHumanPhases.ts#declareRepeatedHumanPhases or prepares them through src/internal/phase-clock/repeatHumanPhases.ts#repeatHumanPhases for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPhases.repeat delegates to declareRepeatedHumanPhases for phase and key naming or to repeatHumanPhases, which validates count and hold and times the declared sequence through compiler-owned prepareAuthoredHumanPhaseSequenceResult while keeping advancing keys; no motion solve or retiming is performed here.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPhases.repeat declares: Returns repeated leg declarations and keys from src/internal/phase-clock/declareRepeatedHumanPhases.ts#declareRepeatedHumanPhases or prepares them through src/internal/phase-clock/repeatHumanPhases.ts#repeatHumanPhases for the Motion compiler. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.

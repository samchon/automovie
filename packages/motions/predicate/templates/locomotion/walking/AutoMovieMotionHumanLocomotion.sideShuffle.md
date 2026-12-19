# src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.sideShuffle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs a side shuffle through performSideShuffle, which composes the authored lateral travel as AutoMovieMotionHumanStep.shuffle over lead, follow and hold phases and returns the prepared result.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

performSideShuffle only passes the authored seconds, travel vector and following step schedule into literal phase and shuffle declarations and binds them to its module-constant AutoMovieMotionCompiler.human composition; the compiler solves the lateral steps and stance.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanLocomotion.sideShuffle declares: Runs a side shuffle through performSideShuffle, which composes the authored lateral travel as AutoMovieMotionHumanStep.shuffle over lead, follow and hold phases and returns the prepared result. The public SDK feature cases in packages/motions/src/executable/cases/feature/locomotionFeatures.ts ("travel", "navigate", "turnInPlace") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.

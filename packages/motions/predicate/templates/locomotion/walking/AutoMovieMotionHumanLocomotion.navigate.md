# src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.navigate

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Navigates a floor by passing a walk-mode Step.locomote operation with destination path and floor bounds to performWindowedTravel over the authored wait, move and hold window.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

navigate constructs only the literal order and floor fields from params and the window phase record before performWindowedTravel compiles the declaration; the compiler plans the route around gaps and solids.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanLocomotion.navigate declares: Navigates a floor by passing a walk-mode Step.locomote operation with destination path and floor bounds to performWindowedTravel over the authored wait, move and hold window. The public SDK feature cases in packages/motions/src/executable/cases/feature/locomotionFeatures.ts ("travel", "navigate", "turnInPlace") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.

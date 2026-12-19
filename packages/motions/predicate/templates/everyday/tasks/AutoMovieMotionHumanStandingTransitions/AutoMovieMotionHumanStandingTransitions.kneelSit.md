# src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.ts#AutoMovieMotionHumanStandingTransitions.kneelSit

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the heels-seated kneel row from src/internal/standing-transitions/standingTransitionsKneelSit.ts#standingTransitionsKneelSit, composing AutoMovieMotionHumanEveryday.kneel with the authored leading knee, placement and hold.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanStandingTransitions.kneelSit calls standingTransitionsKneelSit, which only selects and forwards the kneel row parameters to the kneel template before the Motion compiler solves the posture.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStandingTransitions.kneelSit declares: Returns the heels-seated kneel row from src/internal/standing-transitions/standingTransitionsKneelSit.ts#standingTransitionsKneelSit, composing AutoMovieMotionHumanEveryday.kneel with the authored leading knee, placement and hold. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.

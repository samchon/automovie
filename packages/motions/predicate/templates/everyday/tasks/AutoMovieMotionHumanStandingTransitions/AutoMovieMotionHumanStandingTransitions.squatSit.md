# src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.ts#AutoMovieMotionHumanStandingTransitions.squatSit

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the deep squat-and-rise row from src/internal/standing-transitions/standingTransitionsSquatSit.ts#standingTransitionsSquatSit, composing AutoMovieMotionHumanEveryday.crouch with the authored manner and balance.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanStandingTransitions.squatSit delegates to standingTransitionsSquatSit, which forwards the deep, raised-heel crouch row parameters to the crouch template; the Motion compiler computes the squat.

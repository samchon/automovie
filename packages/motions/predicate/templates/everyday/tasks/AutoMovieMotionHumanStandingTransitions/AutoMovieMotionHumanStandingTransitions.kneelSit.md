# src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.ts#AutoMovieMotionHumanStandingTransitions.kneelSit

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the heels-seated kneel row from src/internal/standing-transitions/standingTransitionsKneelSit.ts#standingTransitionsKneelSit, composing AutoMovieMotionHumanEveryday.kneel with the authored leading knee, placement and hold.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanStandingTransitions.kneelSit calls standingTransitionsKneelSit, which only selects and forwards the kneel row parameters to the kneel template before the Motion compiler solves the posture.

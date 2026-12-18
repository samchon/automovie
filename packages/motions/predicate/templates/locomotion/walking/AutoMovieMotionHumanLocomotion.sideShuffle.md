# src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.sideShuffle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs a side shuffle through performSideShuffle, which composes the authored lateral travel as AutoMovieMotionHumanStep.shuffle over lead, follow and hold phases and returns the prepared result.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

performSideShuffle only passes the authored seconds, travel vector and following step schedule into literal phase and shuffle declarations and compiles through prepareBuiltinMotion; the compiler solves the lateral steps and stance.

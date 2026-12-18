# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.hurry

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Combines the authored walk context with the HUMAN_GAIT_HURRY stride and arm data and delegates to the walk template for the prepared result.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

hurry spreads the cited HUMAN_GAIT_HURRY data over the context params and calls walk, leaving floor mapping, clock declaration and compilation to declareWalk and performTravel with no local calculation.

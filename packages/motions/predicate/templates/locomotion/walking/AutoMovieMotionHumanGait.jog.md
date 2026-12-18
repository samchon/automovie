# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.jog

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Calls the run template with the authored run context and pace set to jog, returning the prepared running result.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

jog supplies only the literal jog pace name in the params and delegates to run, whose declareWalk and performTravel build the declaration and compile it without any local calculation.

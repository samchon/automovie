# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.jog

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Calls the run template with the authored run context and pace set to jog, returning the prepared running result.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

jog supplies only the literal jog pace name in the params and delegates to run, whose declareWalk and performTravel build the declaration and compile it without any local calculation.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanGait.jog declares: Calls the run template with the authored run context and pace set to jog, returning the prepared running result. The public SDK feature cases in packages/motions/src/executable/cases/feature/gaitFeatures.ts ("tiptoe", "stroll", "hurry") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.

# src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.travel

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs level travel through performWindowedTravel over an AutoMovieMotionHumanStep.locomote operation on the move to hold window, returning the prepared travel.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

travel builds the literal wait, move and hold phase window from authored seconds and delegates to performWindowedTravel, which binds them to the module-constant AutoMovieMotionCompiler.human composition selected by the travel operation type; no path or timing is solved here.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanLocomotion.travel declares: Runs level travel through performWindowedTravel over an AutoMovieMotionHumanStep.locomote operation on the move to hold window, returning the prepared travel. The public SDK feature cases in packages/motions/src/executable/cases/feature/locomotionFeatures.ts ("travel", "navigate", "turnInPlace") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.

# src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.routeWithStop

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Executes a two-leg route with a timed intermediate stop through performRouteWithStop, which declares first and resume phases and composes an AutoMovieMotionHumanBase.travel pass at the stop.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

performRouteWithStop only builds literal phase spans from firstSeconds and secondSeconds and carries the authored stop target and route fields into Base.travel before binding them to its module-constant AutoMovieMotionCompiler.human composition; no route, stop time or posture is solved here.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanLocomotion.routeWithStop declares: Executes a two-leg route with a timed intermediate stop through performRouteWithStop, which declares first and resume phases and composes an AutoMovieMotionHumanBase.travel pass at the stop. The public SDK feature cases in packages/motions/src/executable/cases/feature/locomotionFeatures.ts ("travel", "navigate", "turnInPlace") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.

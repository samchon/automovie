# src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.crouchWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Calls performWindowedTravel over an AutoMovieMotionHumanBase.travel declaration carrying the authored route, pelvis bob and optional slow pace on the move to hold window.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

crouchWalk only fills the literal bob mean with the authored pelvis value, defaults pace to the slow name and hands the travel declaration and window to performWindowedTravel, which binds them to one of its module-constant AutoMovieMotionCompiler.human compositions; no crouch pose or route timing is computed here.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanLocomotion.crouchWalk declares: Calls performWindowedTravel over an AutoMovieMotionHumanBase.travel declaration carrying the authored route, pelvis bob and optional slow pace on the move to hold window. The public SDK feature cases in packages/motions/src/executable/cases/feature/locomotionFeatures.ts ("travel", "navigate", "turnInPlace") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.

# src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.turnInPlace

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Calls performWindowedTravel over a walk-mode Step.locomote operation whose facing and step-turn fields come from the authored heading and window, returning the prepared turn.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

turnInPlace only packages the authored facing option and literal step turn mode into the locomotion declaration and passes the window params to performWindowedTravel; the compiler computes the stepped rotation.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanLocomotion.turnInPlace declares: Calls performWindowedTravel over a walk-mode Step.locomote operation whose facing and step-turn fields come from the authored heading and window, returning the prepared turn. The public SDK feature cases in packages/motions/src/executable/cases/feature/locomotionFeatures.ts ("travel", "navigate", "turnInPlace") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.

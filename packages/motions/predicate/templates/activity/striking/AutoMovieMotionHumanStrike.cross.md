# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.cross

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the rear-hand straight cross through the punch template with the authored row preset; the compiler solves the arm strike, pivot and recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.cross.params preset over the authored params and forwards to playPunch, computing no cross trajectory.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.cross: Composes the rear-hand straight cross through the punch template with the authored row preset; the compiler solves the arm strike, pivot and recovery. The feature case `strike-row-cross` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` throws it at the chin of a partner 0.9 m ahead and requires `launch`, `impact` and `recovered` in that order, the right fist on the chin at `impact`, and the right elbow bent 5 to 25 degrees there, the straight's landing band.

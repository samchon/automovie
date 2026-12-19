# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.cross

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the rear-hand straight cross through the punch template with the authored row preset; the compiler solves the arm strike, pivot and recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.cross.params preset over the authored params and forwards to playPunch, computing no cross trajectory.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanStrike.cross` keeps its promise: Composes the rear-hand straight cross through the punch template with the authored row preset; the compiler solves the arm strike, pivot and recovery. The namespace SDK cases in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` (strike-punch-straight, strike-punch-beyond-reach) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.

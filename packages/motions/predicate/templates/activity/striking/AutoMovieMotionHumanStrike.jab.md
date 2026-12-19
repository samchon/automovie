# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.jab

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the lead-hand straight jab through the punch template with the authored row preset; the compiler solves the arm strike and recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.jab.params preset over the authored params and forwards to playPunch, adding no strike trajectory.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanStrike.jab` keeps its promise: Composes the lead-hand straight jab through the punch template with the authored row preset; the compiler solves the arm strike and recovery. The namespace SDK cases in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` (strike-punch-straight, strike-punch-beyond-reach) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.

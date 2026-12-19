# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.spinningHookKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the spinning rear hook heel kick through the foot-strike template with its row preset; the compiler solves the turn, hook arc and recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.spinningHookKick.params hook rear spin preset onto the authored params and forwards to playFootStrike, deriving no turn path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanStrike.spinningHookKick` keeps its promise: Composes the spinning rear hook heel kick through the foot-strike template with its row preset; the compiler solves the turn, hook arc and recovery. The namespace SDK cases in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` (strike-punch-straight, strike-punch-beyond-reach) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.

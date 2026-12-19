# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.axeKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes dropping the raised rear heel through the foot-strike template with its row preset; the compiler solves the downward drop and support.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.axeKick.params axe rear preset onto the authored params and forwards to playFootStrike, deriving no drop trajectory.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanStrike.axeKick` keeps its promise: Composes dropping the raised rear heel through the foot-strike template with its row preset; the compiler solves the downward drop and support. The namespace SDK cases in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` (strike-punch-straight, strike-punch-beyond-reach) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.

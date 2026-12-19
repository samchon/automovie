# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.crescentKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the rear outer crescent sweep through the foot-strike template with its row preset; the compiler solves the sole arc and support.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.crescentKick.params crescent rear preset onto the authored params and forwards to playFootStrike, computing no sweep path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanStrike.crescentKick` keeps its promise: Composes the rear outer crescent sweep through the foot-strike template with its row preset; the compiler solves the sole arc and support. The namespace SDK cases in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` (strike-punch-straight, strike-punch-beyond-reach) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.

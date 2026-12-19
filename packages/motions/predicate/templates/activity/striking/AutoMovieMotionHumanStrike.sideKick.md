# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.sideKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the lead sideways heel thrust through the foot-strike template with its row preset; the compiler solves the heel path and support.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.sideKick.params side lead preset over the authored params and forwards to playFootStrike, deriving no kick motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanStrike.sideKick` keeps its promise: Composes the lead sideways heel thrust through the foot-strike template with its row preset; the compiler solves the heel path and support. The namespace SDK cases in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` (strike-punch-straight, strike-punch-beyond-reach) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.

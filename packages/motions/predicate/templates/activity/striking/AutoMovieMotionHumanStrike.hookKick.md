# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.hookKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the lead hooked heel sweep through the foot-strike template with its row preset; the compiler solves the arc and support.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.hookKick.params hook lead preset over the authored params and forwards to playFootStrike, without computing the arc.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanStrike.hookKick` keeps its promise: Composes the lead hooked heel sweep through the foot-strike template with its row preset; the compiler solves the arc and support. The namespace SDK cases in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` (strike-punch-straight, strike-punch-beyond-reach) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.

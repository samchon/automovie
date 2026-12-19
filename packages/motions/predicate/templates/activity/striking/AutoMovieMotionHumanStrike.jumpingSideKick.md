# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.jumpingSideKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the jumping lead side heel thrust through the foot-strike template with its row preset and hop flight; the compiler solves the jump, heel path and landing.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.jumpingSideKick.params side lead jump preset onto the authored params and forwards to playFootStrike, computing no flight arc.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanStrike.jumpingSideKick` keeps its promise: Composes the jumping lead side heel thrust through the foot-strike template with its row preset and hop flight; the compiler solves the jump, heel path and landing. The namespace SDK cases in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` (strike-punch-straight, strike-punch-beyond-reach) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.

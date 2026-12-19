# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.pushKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the lead-foot push kick through the kick template with its row preset; the compiler solves the chamber, ball-of-foot drive and support.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.pushKick.params push lead preset onto the authored params and forwards to playKick, computing no kick trajectory.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanStrike.pushKick` keeps its promise: Composes the lead-foot push kick through the kick template with its row preset; the compiler solves the chamber, ball-of-foot drive and support. The namespace SDK cases in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` (strike-punch-straight, strike-punch-beyond-reach) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.

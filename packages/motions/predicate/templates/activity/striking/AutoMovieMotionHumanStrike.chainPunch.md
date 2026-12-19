# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.chainPunch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the lead vertical chain punch through the punch template with its row preset; the compiler solves the alternating chain strike rhythm and recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.chainPunch.params vertical-fist lead preset onto the authored params and forwards to playPunch, without computing the chain path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanStrike.chainPunch` keeps its promise: Composes the lead vertical chain punch through the punch template with its row preset; the compiler solves the alternating chain strike rhythm and recovery. The namespace SDK cases in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` (strike-punch-straight, strike-punch-beyond-reach) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.

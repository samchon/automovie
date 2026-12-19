# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.rearChainPunch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the rear vertical chain punch through the punch template with its row preset; the compiler solves the alternating rear-hand strike and recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.rearChainPunch.params vertical-fist rear preset onto the authored params and forwards to playPunch, computing no punch path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanStrike.rearChainPunch` keeps its promise: Composes the rear vertical chain punch through the punch template with its row preset; the compiler solves the alternating rear-hand strike and recovery. The namespace SDK cases in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` (strike-punch-straight, strike-punch-beyond-reach) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.

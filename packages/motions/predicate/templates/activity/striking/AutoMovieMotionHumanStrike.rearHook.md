# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.rearHook

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the rear-hand hook through the punch template with its authored row preset; the compiler solves the rear-arm swing, trunk turn and recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.rearHook.params preset onto the authored params and forwards to playPunch, without computing the hook path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanStrike.rearHook` keeps its promise: Composes the rear-hand hook through the punch template with its authored row preset; the compiler solves the rear-arm swing, trunk turn and recovery. The namespace SDK cases in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` (strike-punch-straight, strike-punch-beyond-reach) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.

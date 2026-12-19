# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.stomp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the rear sole downward stomp through the foot-strike template with its row preset; the compiler solves the sole drive and support.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.stomp.params stomp rear preset over the authored params and forwards to playFootStrike, without computing the stomp path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanStrike.stomp` keeps its promise: Composes the rear sole downward stomp through the foot-strike template with its row preset; the compiler solves the sole drive and support. The namespace SDK cases in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` (strike-punch-straight, strike-punch-beyond-reach) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.

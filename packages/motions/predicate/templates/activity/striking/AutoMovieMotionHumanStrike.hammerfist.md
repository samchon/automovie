# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.hammerfist

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the rear hammerfist downward blow through the punch template with its row preset; the compiler solves the descending arm path and recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.hammerfist.params hammerfist rear preset over the authored params and calls playPunch, without computing the descent.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanStrike.hammerfist` keeps its promise: Composes the rear hammerfist downward blow through the punch template with its row preset; the compiler solves the descending arm path and recovery. The namespace SDK cases in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` (strike-punch-straight, strike-punch-beyond-reach) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.

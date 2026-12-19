# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.rearHook

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the rear-hand hook through the punch template with its authored row preset; the compiler solves the rear-arm swing, trunk turn and recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.rearHook.params preset onto the authored params and forwards to playPunch, without computing the hook path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.rearHook: Composes the rear-hand hook through the punch template with its authored row preset; the compiler solves the rear-arm swing, trunk turn and recovery. The feature case `strike-row-rearHook` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` throws it at the chin of a partner 0.9 m ahead and requires `launch`, `impact` and `recovered` in that order, the right fist on the chin at `impact`, and the right elbow bent 70 to 100 degrees there, the hook's landing band.

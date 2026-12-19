# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.palmHeel

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the rear palm-heel drive through the punch template with its row preset; the compiler solves the palm strike path and recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.palmHeel.params palmHeel rear preset over the authored params and forwards to playPunch, deriving no strike motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.palmHeel: Composes the rear palm-heel drive through the punch template with its row preset; the compiler solves the palm strike path and recovery. The feature case `strike-row-palmHeel` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` throws it at the chin of a partner 0.9 m ahead and requires `launch`, `impact` and `recovered` in that order, the right palm on the chin at `impact`, and the right elbow bent 5 to 25 degrees there, nearly extended like the straight.

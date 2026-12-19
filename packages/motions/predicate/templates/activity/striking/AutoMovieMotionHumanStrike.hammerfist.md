# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.hammerfist

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the rear hammerfist downward blow through the punch template with its row preset; the compiler solves the descending arm path and recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.hammerfist.params hammerfist rear preset over the authored params and calls playPunch, without computing the descent.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.hammerfist: Composes the rear hammerfist downward blow through the punch template with its row preset; the compiler solves the descending arm path and recovery. The feature case `strike-row-hammerfist` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` throws it at the sternum of a partner 0.9 m ahead and requires `launch`, `impact` and `recovered` in that order, the right fist on the sternum at `impact` and lower there than at `launch`, and the right elbow bent 30 to 90 degrees at `impact`, the hammerfist's band.

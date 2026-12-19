# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.roundKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the rear shin round kick through the kick template with its row preset; the compiler solves the chamber, shin arc and support pivot.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.roundKick.params round preset over the authored params and forwards to playKick, without computing the kick path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.roundKick: Composes the rear shin round kick through the kick template with its row preset; the compiler solves the chamber, shin arc and support pivot. The feature case `strike-row-roundKick` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` kicks the abdomen of a partner 1 m ahead and requires `launch`, `impact` and `recovered` in that order and the right foot off the floor at `impact`.

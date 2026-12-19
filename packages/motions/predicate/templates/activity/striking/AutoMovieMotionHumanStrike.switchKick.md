# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.switchKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the lead shin switch round kick through the kick template with its row preset; the compiler solves the chamber, shin arc and pivot.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.switchKick.params round lead preset over the authored params and forwards to playKick, deriving no kick motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.switchKick: Composes the lead shin switch round kick through the kick template with its row preset; the compiler solves the chamber, shin arc and pivot. The feature case `strike-row-switchKick` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` kicks the abdomen of a partner 1 m ahead and requires `launch`, `impact` and `recovered` in that order and the left, lead foot off the floor at `impact`.

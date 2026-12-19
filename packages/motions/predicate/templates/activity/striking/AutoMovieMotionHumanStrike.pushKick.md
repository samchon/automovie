# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.pushKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the lead-foot push kick through the kick template with its row preset; the compiler solves the chamber, ball-of-foot drive and support.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.pushKick.params push lead preset onto the authored params and forwards to playKick, computing no kick trajectory.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.pushKick: Composes the lead-foot push kick through the kick template with its row preset; the compiler solves the chamber, ball-of-foot drive and support. The feature case `strike-row-pushKick` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` kicks the abdomen of a partner 1 m ahead and requires `launch`, `impact` and `recovered` in that order, the ball of the left foot on the abdomen at `impact`, and the left foot off the floor there.

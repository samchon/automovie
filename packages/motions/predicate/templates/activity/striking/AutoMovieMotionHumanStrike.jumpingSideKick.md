# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.jumpingSideKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the jumping lead side heel thrust through the foot-strike template with its row preset and hop flight; the compiler solves the jump, heel path and landing.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.jumpingSideKick.params side lead jump preset onto the authored params and forwards to playFootStrike, computing no flight arc.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.jumpingSideKick: Composes the jumping lead side heel thrust through the foot-strike template with its row preset and hop flight; the compiler solves the jump, heel path and landing. The feature case `strike-row-jumpingSideKick` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` kicks the abdomen of a partner 1 m ahead and requires `launch`, `impact` and `recovered` in that order, the left heel on the abdomen at `impact`, and the right, supporting foot off the floor there, so the body is in the air at the contact.

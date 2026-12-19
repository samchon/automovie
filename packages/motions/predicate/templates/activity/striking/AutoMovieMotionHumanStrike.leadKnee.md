# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.leadKnee

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the lead-knee drive through the knee template with its row preset; the compiler solves the leg path, trunk lean and hold.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.leadKnee.params leg lead preset over the authored params and forwards to playKnee, computing no knee trajectory.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.leadKnee: Composes the lead-knee drive through the knee template with its row preset; the compiler solves the leg path, trunk lean and hold. The feature case `strike-row-leadKnee` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` drives it into the abdomen of a partner 0.55 m ahead and requires `launch`, `impact` and `recovered` in that order, the left knee on the abdomen at `impact`, and the left foot off the floor there.

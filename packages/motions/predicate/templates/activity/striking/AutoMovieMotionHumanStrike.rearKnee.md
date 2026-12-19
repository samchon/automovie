# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.rearKnee

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the rear-knee drive through the knee template with its row preset; the compiler solves the leg path, trunk lean and neck hold.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.rearKnee.params leg rear preset onto the authored params and forwards to playKnee, deriving no knee motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.rearKnee: Composes the rear-knee drive through the knee template with its row preset; the compiler solves the leg path, trunk lean and neck hold. The feature case `strike-row-rearKnee` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` drives it into the abdomen of a partner 0.55 m ahead and requires `launch`, `impact` and `recovered` in that order, the right knee on the abdomen at `impact`, and the right foot off the floor there.

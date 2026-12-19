# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.knee

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the knee drive with trunk lean away, optional clinch neck hold and guard hold phases; the compiler solves the knee path, balance and hold.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playKnee, which writes literal kick-delivery share phases, lean angle ten, telegraph and target outcome descriptors without computing the knee trajectory.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.knee: Composes the knee drive with trunk lean away, optional clinch neck hold and guard hold phases; the compiler solves the knee path, balance and hold. The feature case `strike-row-knee` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` drives the rear knee (`leg: "rear"`) into the abdomen of a partner 0.55 m ahead and requires `launch`, `impact` and `recovered` in that order, the right knee on the abdomen at `impact`, and the right foot off the floor there; the case `strike-knee-shadow` requires a knee at a target of kind `none` to be refused on `at`.

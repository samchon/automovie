# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.defend

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes avoiding or meeting a placed strike with authored reaction clock, limb offers, foot recovery and cut table; the compiler solves the defence.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playDefend, which validates the anchored target and writes literal clearance distances, check angles and reach targets from the authored kind and region, without computing the defence path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.defend: Composes avoiding or meeting a placed strike with authored reaction clock, limb offers, foot recovery and cut table; the compiler solves the defence. The feature case `strike-defend-cover` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` has a partner 0.9 m ahead cover against a jab anchored `jab` at its chin and requires the defender's `read`, `set` and `recovered` in that order; the case `strike-defend-unplaced` requires a cover against `jab` with no such strike placed to be refused on `against` with that anchor.

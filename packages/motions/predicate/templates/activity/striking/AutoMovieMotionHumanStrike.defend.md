# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.defend

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes avoiding or meeting a placed strike with authored reaction clock, limb offers, foot recovery and cut table; the compiler solves the defence.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playDefend, which validates the anchored target and writes literal clearance distances, check angles and reach targets from the authored kind and region, without computing the defence path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.defend: Composes avoiding or meeting a placed strike with authored reaction clock, limb offers, foot recovery and cut table; the compiler solves the defence. The public SDK test `packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.remaining.test.ts` ("strike defend refuses an unknown strike anchor") exercises `AutoMovieMotionHumanStrike.defend` directly and asserts that strike defend refuses an unknown strike anchor.

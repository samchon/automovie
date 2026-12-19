# src/templates/activity/striking/AutoMovieMotionHumanStageFight.ts#AutoMovieMotionHumanStageFight.stageSlap

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a slap passing half a hand length clear of the partner's region through the touch template; the compiler solves the deliberate miss.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads literal HUMAN_STAGE_TOUCH.stageSlap fields and dominant-hand default onto the authored params passed to Touch.touch, without measuring the clearance.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStageFight.stageSlap: Composes a slap passing half a hand length clear of the partner's region through the touch template; the compiler solves the deliberate miss. The public SDK test `packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStageFight.test.ts` ("stage fight row stageSlap prepares its stopped-short blow") exercises `AutoMovieMotionHumanStageFight.stageSlap` directly and asserts that stage fight row stageSlap prepares its stopped-short blow.

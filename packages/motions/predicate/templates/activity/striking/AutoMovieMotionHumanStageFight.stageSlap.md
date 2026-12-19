# src/templates/activity/striking/AutoMovieMotionHumanStageFight.ts#AutoMovieMotionHumanStageFight.stageSlap

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a slap passing half a hand length clear of the partner's region through the touch template; the compiler solves the deliberate miss.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads literal HUMAN_STAGE_TOUCH.stageSlap fields and dominant-hand default onto the authored params passed to Touch.touch, without measuring the clearance.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStageFight.stageSlap: Composes a slap passing half a hand length clear of the partner's region through the touch template; the compiler solves the deliberate miss. The feature case `stagefight-stage-slap` in `packages/motions/src/executable/cases/feature/stageFightFeatures.ts` stage-slaps the left jaw of a partner 0.52 m ahead and requires the right palm to stay more than the site tolerance from that jaw from `ready` to `strokeEnd`, so the slap never lands.

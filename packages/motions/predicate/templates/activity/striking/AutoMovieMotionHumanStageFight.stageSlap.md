# src/templates/activity/striking/AutoMovieMotionHumanStageFight.ts#AutoMovieMotionHumanStageFight.stageSlap

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a slap passing half a hand length clear of the partner's region through the touch template; the compiler solves the deliberate miss.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads literal HUMAN_STAGE_TOUCH.stageSlap fields and dominant-hand default onto the authored params passed to Touch.touch, without measuring the clearance.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanStageFight.stageSlap` keeps its promise: Composes a slap passing half a hand length clear of the partner's region through the touch template; the compiler solves the deliberate miss. The namespace SDK cases in `packages/motions/src/executable/cases/feature/stageFightFeatures.ts` (stageFightFeatures) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.

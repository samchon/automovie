# src/templates/activity/striking/AutoMovieMotionHumanStageFight.ts#AutoMovieMotionHumanStageFight.slap

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes an open-palm slap to the partner's region through the touch template with the stage slap preset; the compiler solves the approach, contact and recoil.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads literal HUMAN_STAGE_TOUCH.slap values and the dominant-hand default onto the authored params before calling Touch.touch, without reading the partner.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanStageFight.slap` keeps its promise: Composes an open-palm slap to the partner's region through the touch template with the stage slap preset; the compiler solves the approach, contact and recoil. The SDK test coverage in `packages/motions/src/executable/cases/feature/stageFightFeatures.ts` (stageFightFeatures) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.

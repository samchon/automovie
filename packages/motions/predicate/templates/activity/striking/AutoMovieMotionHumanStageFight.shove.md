# src/templates/activity/striking/AutoMovieMotionHumanStageFight.ts#AutoMovieMotionHumanStageFight.shove

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a palm press or two-palm shove on the partner through the touch template; the compiler solves the palms' placement and contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads literal HUMAN_STAGE_TOUCH.shove fields and the dominant-hand default onto the authored params before Touch.touch, deriving no push motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanStageFight.shove` keeps its promise: Composes a palm press or two-palm shove on the partner through the touch template; the compiler solves the palms' placement and contact. The SDK test coverage in `packages/motions/src/executable/cases/feature/stageFightFeatures.ts` (stageFightFeatures) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.

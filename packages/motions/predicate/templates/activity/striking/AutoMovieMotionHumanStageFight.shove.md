# src/templates/activity/striking/AutoMovieMotionHumanStageFight.ts#AutoMovieMotionHumanStageFight.shove

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a palm press or two-palm shove on the partner through the touch template; the compiler solves the palms' placement and contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads literal HUMAN_STAGE_TOUCH.shove fields and the dominant-hand default onto the authored params before Touch.touch, deriving no push motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStageFight.shove: Composes a palm press or two-palm shove on the partner through the touch template; the compiler solves the palms' placement and contact. The feature case `stagefight-shove` in `packages/motions/src/executable/cases/feature/stageFightFeatures.ts` shoves the sternum of a partner 0.52 m ahead, the partner leaning back on the shove's `ready`, and requires the right palm on the sternum at `ready`.

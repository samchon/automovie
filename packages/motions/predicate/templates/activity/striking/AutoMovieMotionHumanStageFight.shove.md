# src/templates/activity/striking/AutoMovieMotionHumanStageFight.ts#AutoMovieMotionHumanStageFight.shove

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a palm press or two-palm shove on the partner through the touch template; the compiler solves the palms' placement and contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads literal HUMAN_STAGE_TOUCH.shove fields and the dominant-hand default onto the authored params before Touch.touch, deriving no push motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStageFight.shove: Composes a palm press or two-palm shove on the partner through the touch template; the compiler solves the palms' placement and contact. The concrete case `stagefight-shove` in `packages/motions/src/executable/cases/feature/stageFightFeatures.ts` exercises `AutoMovieMotionHumanStageFight.shove` through the public motion composition.

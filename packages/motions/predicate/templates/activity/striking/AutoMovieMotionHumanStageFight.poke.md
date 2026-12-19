# src/templates/activity/striking/AutoMovieMotionHumanStageFight.ts#AutoMovieMotionHumanStageFight.poke

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes repeated forefinger pokes to the partner's region through the touch template with the poke preset; the compiler solves the touch and count motion.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads literal HUMAN_STAGE_TOUCH.poke settings and the dominant-hand default onto the authored params before Touch.touch, without reading the target.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStageFight.poke: Composes repeated forefinger pokes to the partner's region through the touch template with the poke preset; the compiler solves the touch and count motion. The concrete case `stagefight-poke` in `packages/motions/src/executable/cases/feature/stageFightFeatures.ts` exercises `AutoMovieMotionHumanStageFight.poke` through the public motion composition.

# src/templates/activity/striking/AutoMovieMotionHumanStageFight.ts#AutoMovieMotionHumanStageFight.poke

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes repeated forefinger pokes to the partner's region through the touch template with the poke preset; the compiler solves the touch and count motion.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads literal HUMAN_STAGE_TOUCH.poke settings and the dominant-hand default onto the authored params before Touch.touch, without reading the target.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStageFight.poke: Composes repeated forefinger pokes to the partner's region through the touch template with the poke preset; the compiler solves the touch and count motion. The feature case `stagefight-poke` in `packages/motions/src/executable/cases/feature/stageFightFeatures.ts` pokes the sternum of a partner 0.52 m ahead twice (`count: 2`), the partner leaning back on the poke's `ready`, and requires the right index fingertip pad on the sternum at `ready`.

# src/templates/activity/striking/AutoMovieMotionHumanStageFight.ts#AutoMovieMotionHumanStageFight.slap

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes an open-palm slap to the partner's region through the touch template with the stage slap preset; the compiler solves the approach, contact and recoil.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads literal HUMAN_STAGE_TOUCH.slap values and the dominant-hand default onto the authored params before calling Touch.touch, without reading the partner.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStageFight.slap: Composes an open-palm slap to the partner's region through the touch template with the stage slap preset; the compiler solves the approach, contact and recoil. The feature case `stagefight-slap` in `packages/motions/src/executable/cases/feature/stageFightFeatures.ts` slaps the left jaw of a partner 0.52 m ahead, who reacts `slapped` on the slap's `ready`, and requires the right palm's skin on that jaw at `ready`.

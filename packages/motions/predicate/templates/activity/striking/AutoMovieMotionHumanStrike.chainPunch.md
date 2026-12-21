# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.chainPunch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Compose the lead vertical chain punch through the punch template.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanStrike.chainPunch` forwards `props` to `punch` with `hand: 'lead'` and `technique: 'verticalFist'` (`fist` effector plus rear `Guard.hold`), leaving linear punch mechanics to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `strike-row-chainPunch` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` throws it at the sternum of a partner 0.9 m ahead and requires `launch`, `impact` and `recovered` in that order and the left fist on the sternum at `impact`.

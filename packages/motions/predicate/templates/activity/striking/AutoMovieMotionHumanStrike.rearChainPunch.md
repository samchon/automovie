# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.rearChainPunch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Compose the rear vertical chain punch through the punch template.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanStrike.rearChainPunch` forwards `props` to `punch` with `hand: 'rear'` and `technique: 'verticalFist'` (`fist` effector plus lead `Guard.hold`), leaving rear vertical-fist delivery to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `strike-row-rearChainPunch` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` throws it at the sternum of a partner 0.9 m ahead and requires `launch`, `impact` and `recovered` in that order and the right fist on the sternum at `impact`.

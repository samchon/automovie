# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.hammerfist

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Compose the rear hammerfist downward blow through the punch template.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanStrike.hammerfist` forwards `props` to `punch` with `hand: 'rear'` and `technique: 'hammerfist'` (`fist` effector plus lead `Guard.hold`), leaving hammer-strike path solving to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `strike-row-hammerfist` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` throws it at the sternum of a partner 0.9 m ahead and requires `launch`, `impact` and `recovered` in that order, the right fist on the sternum at `impact` and lower there than at `launch`, and the right elbow bent 30 to 90 degrees at `impact`, the hammerfist's band.

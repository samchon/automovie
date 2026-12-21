# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.cross

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Compose the rear-hand straight cross through the punch template.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanStrike.cross` forwards `props` to `punch` with `hand: 'rear'` and `technique: 'straight'` (`fist` effector plus lead `Guard.hold`), leaving trunk rotation and punch reach to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `strike-row-cross` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` throws it at the chin of a partner 0.9 m ahead and requires `launch`, `impact` and `recovered` in that order, the right fist on the chin at `impact`, and the right elbow bent 5 to 25 degrees there, the straight's landing band.

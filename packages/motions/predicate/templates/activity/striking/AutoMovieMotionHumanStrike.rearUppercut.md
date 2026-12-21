# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.rearUppercut

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Compose the rear-hand uppercut through the punch template.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanStrike.rearUppercut` forwards `props` to `punch` with `hand: 'rear'` and `technique: 'uppercut'` (`fist` effector plus lead `Guard.hold`), leaving rising rear-fist path to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `strike-row-rearUppercut` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` throws it at the chin of a partner 0.9 m ahead and requires `launch`, `impact` and `recovered` in that order, the right fist on the chin at `impact`, and the right elbow bent 60 to 100 degrees there, the uppercut's landing band.

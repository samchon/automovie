# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.leadUppercut

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Compose the lead-hand uppercut through the punch template.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanStrike.leadUppercut` forwards `props` to `punch` with `hand: 'lead'` and `technique: 'uppercut'` (`fist` effector plus rear `Guard.hold`), leaving upward fist arc to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `strike-row-leadUppercut` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` throws it at the chin of a partner 0.9 m ahead and requires `launch`, `impact` and `recovered` in that order, the left fist on the chin at `impact`, and the left elbow bent 60 to 100 degrees there, the uppercut's landing band.

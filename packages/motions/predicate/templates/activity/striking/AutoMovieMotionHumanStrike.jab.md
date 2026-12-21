# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.jab

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Compose the lead-hand straight jab through the punch template.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanStrike.jab` forwards `props` to `punch` with `hand: 'lead'` and `technique: 'straight'` (`fist` effector plus rear `Guard.hold`), leaving lead-arm extension and guard hold to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `strike-row-jab` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` throws it at the chin of a partner 0.9 m ahead and requires `launch`, `impact` and `recovered` in that order, the left fist on the chin at `impact`, and the left elbow bent 5 to 25 degrees there, the straight's landing band.

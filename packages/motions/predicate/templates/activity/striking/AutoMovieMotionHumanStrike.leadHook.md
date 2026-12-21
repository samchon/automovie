# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.leadHook

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Compose the lead-hand hook through the punch template.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanStrike.leadHook` forwards `props` to `punch` with `hand: 'lead'` and `technique: 'hook'` (`fist` effector plus rear `Guard.hold`), leaving curved lead-hook trajectory to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `strike-row-leadHook` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` throws it at the chin of a partner 0.9 m ahead and requires `launch`, `impact` and `recovered` in that order, the left fist on the chin at `impact`, and the left elbow bent 70 to 100 degrees there, the hook's landing band.

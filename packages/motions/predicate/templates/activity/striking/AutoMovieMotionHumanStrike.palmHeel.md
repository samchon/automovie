# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.palmHeel

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Compose the rear palm-heel drive through the punch template.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanStrike.palmHeel` forwards `props` to `punch` with `hand: 'rear'` and `technique: 'palmHeel'` (`palm` effector plus lead `Guard.hold`), leaving wrist extension and thrust path to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `strike-row-palmHeel` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` throws it at the chin of a partner 0.9 m ahead and requires `launch`, `impact` and `recovered` in that order, the right palm on the chin at `impact`, and the right elbow bent 5 to 25 degrees there, nearly extended like the straight.

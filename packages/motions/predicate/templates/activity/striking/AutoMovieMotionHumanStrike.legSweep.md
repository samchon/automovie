# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.legSweep

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Compose the lead sole sweep through the foot-strike template.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanStrike.legSweep` forwards `props` to `footStrike` with `leg: 'lead'` and `technique: 'sweep'` (`sole` effector), leaving low sweeping foot clearance and balance to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `strike-row-legSweep` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` sweeps the right heel of a partner 0.55 m ahead and requires `launch`, `impact` and `recovered` in that order and the left sole on that heel at `impact`.

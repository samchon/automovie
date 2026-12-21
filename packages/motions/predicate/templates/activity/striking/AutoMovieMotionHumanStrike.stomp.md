# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.stomp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Compose the rear sole downward stomp through the foot-strike template.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanStrike.stomp` forwards `props` to `footStrike` with `leg: 'rear'` and `technique: 'stomp'` (`sole` effector), leaving vertical leg lift and downward impact to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `strike-row-stomp` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` stamps on the left foot of a partner 0.55 m ahead and requires `launch`, `impact` and `recovered` in that order, and the right sole on that foot's top at `impact`, lower there than at `launch`.

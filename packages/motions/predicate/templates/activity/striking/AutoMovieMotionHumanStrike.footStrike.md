# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.footStrike

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Bring the chosen heel or sole through the target over the staged support.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanStrike.footStrike` selects `sole` for `crescent`/`stomp`/`sweep` and `heel` for other techniques before calling `blow`, computing no foot trajectory or support balance locally.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `strike-row-footStrike` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` throws a lead side kick (`technique: "side"`, `leg: "lead"`) at the abdomen of a partner 1 m ahead and requires `launch`, `impact` and `recovered` in that order, the left heel on the abdomen at `impact`, and the left foot off the floor there.

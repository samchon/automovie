# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.kick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Strike with the shin for a round kick or the ball of the foot for a push kick.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanStrike.kick` selects `shin` for `round` and `ball` otherwise before forwarding to `blow`, assembling only the phase clock and `Weapon.strike` leg operand.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `strike-row-kick` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` throws a rear round kick (`technique: "round"`, `leg: "rear"`) at the abdomen of a partner 1 m ahead and requires `launch`, `impact` and `recovered` in that order and the right foot off the floor at `impact`.

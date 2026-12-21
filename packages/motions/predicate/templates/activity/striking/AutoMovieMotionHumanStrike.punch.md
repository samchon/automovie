# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.punch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Strike with the selected hand and keep the opposite glove on guard throughout recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanStrike.punch` appends a `Guard.hold` layer for the non-striking hand and selects `palm`, `handBack` or `fist` before calling `blow`, computing no strike path or timing locally.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `strike-punch-straight` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` throws a straight at the sternum of a partner 0.9 m ahead and requires `launch`, `impact` and `recovered` in that order and the left, lead fist on the sternum at `impact`; the case `strike-punch-beyond-reach` requires the same straight at a partner 5 m to the side to be refused on `elbow`.

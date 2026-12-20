# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.knee

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Drive the selected knee from chamber to impact over the authored support.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Weapon.strike receives the contact surface, windup, direction and outcome. The compiler fits the motion and resolves the entered stance for sided blows.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `strike-row-knee` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` drives the rear knee (`leg: "rear"`) into the abdomen of a partner 0.55 m ahead and requires `launch`, `impact` and `recovered` in that order, the right knee on the abdomen at `impact`, and the right foot off the floor there; the case `strike-knee-shadow` requires a knee at a target of kind `none` to be refused on `at`.

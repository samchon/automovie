# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.closeStrike

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Bring an elbow, the back of a hand or the forehead to the target on the authored body motion.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanStrike.closeStrike` maps `headbutt` to `forehead`, `spinningBackfist` to `handBack`, and other techniques to `elbow` before invoking `blow`, computing no strike trajectory or joint limits locally.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `strike-row-closeStrike` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` throws a rising elbow with the lead arm (`arm: "lead"`) at the chin of a partner 0.55 m ahead and requires `launch`, `impact` and `recovered` in that order, the left elbow's point on the chin at `impact`, and that elbow folded past 120 degrees there.

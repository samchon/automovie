# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.headbutt

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Drive the forehead to the target with the staged trunk movement.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanStrike.headbutt` forwards `props` to `closeStrike` with `arm: 'rear'` and `technique: 'headbutt'` (`forehead` effector on the head), leaving neck flexion and impact control to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `strike-row-headbutt` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` drives it at the nose bridge of a partner 0.55 m ahead and requires `launch`, `impact` and `recovered` in that order and the forehead on the nose bridge at `impact`.

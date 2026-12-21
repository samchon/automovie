# src/templates/activity/striking/AutoMovieMotionHumanMelee.ts#AutoMovieMotionHumanMelee.knifeSlash

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Compose a knife slash across from the knife-hand side through Fencing.cut.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanMelee.knifeSlash` delegates directly to `Fencing.cut` with `from: 'forehand'` and lateral `through.x` set to `1` for right-handed or `-1` for left-handed; forehand blade arc and wrist alignment belong to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `weapon-knifeSlash` in `packages/motions/src/executable/cases/feature/weaponFeatures.ts` slashes a knife taken in the right hand at a point 1 m ahead at chest height and requires `strokeStart`, `stroke` and `strokeEnd` in that order with the right hand still gripping the knife at `stroke`.

# src/templates/activity/striking/AutoMovieMotionHumanMelee.ts#AutoMovieMotionHumanMelee.knifeSlash

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a knife slash across from the knife-hand side through Fencing.cut; the compiler solves the blade edge path and contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Adds the literal from forehand override to the authored params and delegates to Fencing.cut, computing no slash geometry.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanMelee.knifeSlash: Composes a knife slash across from the knife-hand side through Fencing.cut; the compiler solves the blade edge path and contact. The feature case `weapon-knifeSlash` in `packages/motions/src/executable/cases/feature/weaponFeatures.ts` slashes a knife taken in the right hand at a point 1 m ahead at chest height and requires `strokeStart`, `stroke` and `strokeEnd` in that order with the right hand still gripping the knife at `stroke`.

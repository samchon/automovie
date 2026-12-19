# src/templates/activity/striking/AutoMovieMotionHumanMelee.ts#AutoMovieMotionHumanMelee.knifeSlash

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a knife slash across from the knife-hand side through Fencing.cut; the compiler solves the blade edge path and contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Adds the literal from forehand override to the authored params and delegates to Fencing.cut, computing no slash geometry.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanMelee.knifeSlash: Composes a knife slash across from the knife-hand side through Fencing.cut; the compiler solves the blade edge path and contact. The concrete case `weapon-knifeSlash` in `packages/motions/src/executable/cases/feature/weaponFeatures.ts` exercises `AutoMovieMotionHumanMelee.knifeSlash` through the public motion composition.

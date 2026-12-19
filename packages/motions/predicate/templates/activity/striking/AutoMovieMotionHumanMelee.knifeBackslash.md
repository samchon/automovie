# src/templates/activity/striking/AutoMovieMotionHumanMelee.ts#AutoMovieMotionHumanMelee.knifeBackslash

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a backhand knife slash from the off side through Fencing.cut; the compiler solves the reverse edge path and contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Adds the literal from backhand override to the authored params and forwards to Fencing.cut, without computing the slash path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanMelee.knifeBackslash: Composes a backhand knife slash from the off side through Fencing.cut; the compiler solves the reverse edge path and contact. The feature case `weapon-knifeBackslash` in `packages/motions/src/executable/cases/feature/weaponFeatures.ts` backslashes a knife taken in the right hand at a point 1 m ahead at chest height and requires `strokeStart`, `stroke` and `strokeEnd` in that order with the right hand still gripping the knife at `stroke`.

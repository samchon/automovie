# src/templates/activity/striking/AutoMovieMotionHumanMelee.ts#AutoMovieMotionHumanMelee.knifeStab

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a forward point-first knife thrust through Fencing.thrust; the compiler solves the thrust path and target contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Forwards the authored context unchanged to AutoMovieMotionHumanFencing.thrust, constructing no knife motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanMelee.knifeStab: Composes a forward point-first knife thrust through Fencing.thrust; the compiler solves the thrust path and target contact. The feature case `weapon-knife-stab` in `packages/motions/src/executable/cases/feature/weaponFeatures.ts` stabs with a knife taken by its grip in the right hand at a point 1 m ahead at chest height and requires the knife's point on that point at `stroke` with the hand still gripping it.

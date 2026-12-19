# src/templates/activity/striking/AutoMovieMotionHumanMelee.ts#AutoMovieMotionHumanMelee.knifeStab

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a forward point-first knife thrust through Fencing.thrust; the compiler solves the thrust path and target contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Forwards the authored context unchanged to AutoMovieMotionHumanFencing.thrust, constructing no knife motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanMelee.knifeStab: Composes a forward point-first knife thrust through Fencing.thrust; the compiler solves the thrust path and target contact. The concrete case `weapon-knife-stab` in `packages/motions/src/executable/cases/feature/weaponFeatures.ts` exercises `AutoMovieMotionHumanMelee.knifeStab` through the public motion composition.

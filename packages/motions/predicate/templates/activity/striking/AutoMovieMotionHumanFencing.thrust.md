# src/templates/activity/striking/AutoMovieMotionHumanFencing.ts#AutoMovieMotionHumanFencing.thrust

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the thrust phases with a point-first blade strike and optional support grip; the compiler solves the point path and contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playBladeAttack, which writes literal windup tuck, thrust peak range and through vector from the authored attack params, without computing thrust motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFencing.thrust: Composes the thrust phases with a point-first blade strike and optional support grip; the compiler solves the point path and contact. The concrete case `weapon-thrust` in `packages/motions/src/executable/cases/feature/weaponFeatures.ts` exercises `AutoMovieMotionHumanFencing.thrust` through the public motion composition.

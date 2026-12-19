# src/templates/activity/striking/AutoMovieMotionHumanFencing.ts#AutoMovieMotionHumanFencing.dropWeapon

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes letting the held weapon fall from the grip through the household drop-object template; the compiler solves grip release and prop fall.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Forwards the authored occurrence context to AutoMovieMotionHumanHousehold.dropObject, constructing no falling pose or release timing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFencing.dropWeapon: Composes letting the held weapon fall from the grip through the household drop-object template; the compiler solves grip release and prop fall. The concrete case `weapon-drop` in `packages/motions/src/executable/cases/feature/weaponFeatures.ts` exercises `AutoMovieMotionHumanFencing.dropWeapon` through the public motion composition.

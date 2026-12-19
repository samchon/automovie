# src/templates/activity/striking/AutoMovieMotionHumanFencing.ts#AutoMovieMotionHumanFencing.dropWeapon

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes letting the held weapon fall from the grip through the household drop-object template; the compiler solves grip release and prop fall.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Forwards the authored occurrence context to AutoMovieMotionHumanHousehold.dropObject, constructing no falling pose or release timing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanFencing.dropWeapon` keeps its promise: Composes letting the held weapon fall from the grip through the household drop-object template; the compiler solves grip release and prop fall. The SDK test coverage in `packages/motions/src/executable/cases/feature/weaponFeatures.ts` (weapon-drop) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.

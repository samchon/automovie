# src/templates/activity/striking/AutoMovieMotionHumanFencing.ts#AutoMovieMotionHumanFencing.dropWeapon

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes letting the held weapon fall from the grip through the household drop-object template; the compiler solves grip release and prop fall.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Forwards the authored occurrence context to AutoMovieMotionHumanHousehold.dropObject, constructing no falling pose or release timing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFencing.dropWeapon: Composes letting the held weapon fall from the grip through the household drop-object template; the compiler solves grip release and prop fall. The feature case `weapon-drop` in `packages/motions/src/executable/cases/feature/weaponFeatures.ts` drops a sword held in the right hand after 0.4 s with a 0.45 s opening, and requires the hand gripping the sword at `grip` and no right-hand contact with it at the film's end.

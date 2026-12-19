# src/templates/activity/striking/AutoMovieMotionHumanFencing.ts#AutoMovieMotionHumanFencing.armedTravel

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the locomotion travel with the held prop kept in hand through the travel template; the compiler solves the armed walk.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Forwards the authored occurrence context to AutoMovieMotionHumanLocomotion.travel without changing the held prop or deriving any path value.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFencing.armedTravel: Composes the locomotion travel with the held prop kept in hand through the travel template; the compiler solves the armed walk. The feature case `weapon-armed-travel` in `packages/motions/src/executable/cases/feature/weaponFeatures.ts` walks 2 m ahead over 4 s with a sword in the right hand, and requires the hips over that floor point at `arrive`, the hand still gripping the sword there, and the body ending standing.

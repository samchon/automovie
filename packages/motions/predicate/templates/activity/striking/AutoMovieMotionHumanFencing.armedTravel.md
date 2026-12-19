# src/templates/activity/striking/AutoMovieMotionHumanFencing.ts#AutoMovieMotionHumanFencing.armedTravel

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the locomotion travel with the held prop kept in hand through the travel template; the compiler solves the armed walk.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Forwards the authored occurrence context to AutoMovieMotionHumanLocomotion.travel without changing the held prop or deriving any path value.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanFencing.armedTravel` keeps its promise: Composes the locomotion travel with the held prop kept in hand through the travel template; the compiler solves the armed walk. The SDK test coverage in `packages/motions/src/executable/cases/feature/weaponFeatures.ts` (weapon-armed-travel) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.

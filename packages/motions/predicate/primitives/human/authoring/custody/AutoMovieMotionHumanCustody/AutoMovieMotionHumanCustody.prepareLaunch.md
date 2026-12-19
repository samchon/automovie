# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.prepareLaunch

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a held prop released into flight with its aim, optional swing and the end of the hold; the Motion compiler ends the grip and plans the flight.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and wraps the given props in the literal `custodyLaunch` operation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanCustody.prepareLaunch` keeps its promise: Motion primitive. It declares a held prop released into flight with its aim, optional swing and the end of the hold; the Motion compiler ends the grip and plans the flight. The SDK cases in `packages/motions/src/executable/cases/feature/dartFeatures.ts` (darts-throw-right) and `packages/motions/src/executable/cases/feature/throwFeatures.ts` (throw-*) exercise this declaration through the compiled template paths that use it, including the shared motion bounds of joint limits, clearance, continuity and determinism.

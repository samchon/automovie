# src/templates/interaction/handling/AutoMovieMotionHumanPropActs.ts#AutoMovieMotionHumanPropActs.release

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes an overlay hand-opening action that releases a held prop with inherited velocity or looses a launched prop along its line at the given speed, emitting the decisive `open` event.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/prop-custody/prepareHumanLetGo.ts#prepareHumanLetGo`, which builds `custodyLaunch` and/or `custodyLoose` operands with the authored lines and speed on the precompiled `LET_GO` template. The Motion compiler computes the prop flight and hand opening.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanPropActs.release` keeps its promise: Motion template. It composes an overlay hand-opening action that releases a held prop with inherited velocity or looses a launched prop along its line at the given speed, emitting the decisive `open` event. The SDK test coverage in `packages/motions/src/executable/cases/feature/releaseFeatures.ts` (release-held-ball) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.

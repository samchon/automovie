# src/templates/interaction/handling/AutoMovieMotionHumanPropActs.ts#AutoMovieMotionHumanPropActs.release

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes an overlay hand-opening action that releases a held prop with inherited velocity or looses a launched prop along its line at the given speed, emitting the decisive `open` event.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/prop-custody/prepareHumanLetGo.ts#prepareHumanLetGo`, which builds `custodyLaunch` and/or `custodyLoose` operands with the authored lines and speed on the precompiled `LET_GO` template. The Motion compiler computes the prop flight and hand opening.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanPropActs.release: Motion template. It composes an overlay hand-opening action that releases a held prop with inherited velocity or looses a launched prop along its line at the given speed, emitting the decisive `open` event. The feature case `release-held-ball` in `packages/motions/src/executable/cases/feature/releaseFeatures.ts` stages the shared throw-case ball held in the right hand of an average performer, who stands for 1.5 s. It plays `release` of the ball by the right hand as an overlay over that stand. It requires the right hand to grip the ball at the film's start and not at its end, and the ball's `grip` site to fall by more than the site tolerance from `open` to the film's end.

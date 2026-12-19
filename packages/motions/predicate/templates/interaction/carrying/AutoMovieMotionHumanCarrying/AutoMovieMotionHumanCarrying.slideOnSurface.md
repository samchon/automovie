# src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.slideOnSurface

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a two-handed prop slide over its work surface by declaring a world mark and a proportional X/Z frame target on the prop root, then binding them to the rigid two-hand carry template.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/carrying/prepareHumanTabletopMove.ts#prepareHumanTabletopMove`, passing the literal `proportional` target from the local `at` frame helper. That helper builds the phase and `custodyShare` declarations on the precompiled `RIGID_CARRY` declaration; the Motion compiler moves the prop and hands.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCarrying.slideOnSurface promises that a load held in both hands slides across the floor plan to the authored destination at the height it entered with, with both hands still gripping it at `arrive`. The feature case `carry-slide-on-surface` in `packages/motions/src/executable/cases/feature/carryingFeatures.ts` stages a side-handled box at (0, 1, 0.45), has both hands take it by its side handles without lifting it, and slides it to x 0.15, z 0.45 over 1 s. It then requires at `arrive` that both hands grip the box and that the box's left handle has moved 0.15 m across the floor and neither risen nor fallen, each within the site tolerance. The public SDK test `packages/motions/src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.remaining.test.ts` ("carrying slideOnSurface refuses an unstaged held prop") calls the template on the shared fixture, which stages no prop, with params cast past their type and the unstaged prop `missing`. It checks only that the result is a failure with a non-empty finding path, not which parameter is refused.

# src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.carry

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a walk with a rigid prop held in both hands, selecting box or level tray orientation from the authored type and moving the prop to its arrival pose by the last footfall.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/carrying/prepareHumanCarryWalk.ts#prepareHumanCarryWalk` with `context.params.type`; the helper assembles literal phase, `stepLocomote`, `custodyShare` and holder declarations bound to the precompiled template. The Motion compiler solves the walk, prop path and grips.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCarrying.carry promises a walk to the authored floor point with a rigid load kept in both hands, the load reaching its authored arrival as the last foot lands, for the load type the author names. The feature case `carry-generic-box` in `packages/motions/src/executable/cases/feature/carryingFeatures.ts` takes a side-handled box by both handles, carries it with `type: "box"` 1.5 m ahead, and requires at the carry's `arrive` both hands still gripping the box, the root on the walk's floor point, and the box's left handle moved 1.5 m across the floor and no higher or lower, each within the site tolerance.

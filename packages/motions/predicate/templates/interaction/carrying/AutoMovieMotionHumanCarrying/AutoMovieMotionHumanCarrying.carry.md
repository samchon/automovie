# src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.carry

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a walk with a rigid prop held in both hands, selecting box or level tray orientation from the authored type and moving the prop to its arrival pose by the last footfall.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/carrying/prepareHumanCarryWalk.ts#prepareHumanCarryWalk` with `context.params.type`; the helper assembles literal phase, `stepLocomote`, `custodyShare` and holder declarations bound to the precompiled template. The Motion compiler solves the walk, prop path and grips.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCarrying.carry: Motion template. It composes a walk with a rigid prop held in both hands, selecting box or level tray orientation from the authored type and moving the prop to its arrival pose by the last footfall. The public SDK test `packages/motions/src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.remaining.test.ts` ("carrying carryHang prepares the hanging carry and its settled event") exercises `AutoMovieMotionHumanCarrying.carry` directly and asserts that carrying carryHang prepares the hanging carry and its settled event.

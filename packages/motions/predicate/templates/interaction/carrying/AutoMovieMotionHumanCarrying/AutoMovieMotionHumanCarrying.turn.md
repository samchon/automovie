# src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.turn

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes an in-place step turn to a heading with a two-hand prop carry over travel and arrive phases, using the rigid carry declaration and its interrupt table.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/carrying/prepareHumanCarryTurn.ts#prepareHumanCarryTurn`, which emits `stepLocomote` and `custodyCarry` operations and fixed phase lengths from the authored facing and seconds. The Motion compiler solves the step turn and prop carry.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCarrying.turn promises that the feet step round in place to the authored heading while both hands keep the load before the body, settling at `arrive`. The feature case `carry-turn-in-place` in `packages/motions/src/executable/cases/feature/carryingFeatures.ts` stages a side-handled box at (0, 1, 0.45), has both hands take it by its side handles without lifting it, and turns to yaw 90° over 2 s. It then requires at `arrive` that both hands grip the box, that the hips stand over the origin on the floor within the site tolerance, and that the box's left handle has moved across the floor by more than the site tolerance. The public SDK test `packages/motions/src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.remaining.test.ts` ("carrying turn refuses an unstaged held prop") calls the template on the shared fixture, which stages no prop, with params cast past their type and the unstaged prop `missing`. It checks only that the result is a failure with a non-empty finding path, not which parameter is refused.

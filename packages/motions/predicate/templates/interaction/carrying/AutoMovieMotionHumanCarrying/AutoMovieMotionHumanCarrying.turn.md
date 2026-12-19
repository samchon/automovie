# src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.turn

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes an in-place step turn to a heading with a two-hand prop carry over travel and arrive phases, using the rigid carry declaration and its interrupt table.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/carrying/prepareHumanCarryTurn.ts#prepareHumanCarryTurn`, which emits `stepLocomote` and `custodyCarry` operations and fixed phase lengths from the authored facing and seconds. The Motion compiler solves the step turn and prop carry.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCarrying.turn: Motion template. It composes an in-place step turn to a heading with a two-hand prop carry over travel and arrive phases, using the rigid carry declaration and its interrupt table. The public SDK test `packages/motions/src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.remaining.test.ts` ("carrying turn refuses an unstaged held prop") exercises `AutoMovieMotionHumanCarrying.turn` directly and asserts that carrying turn refuses an unstaged held prop.

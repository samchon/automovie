# src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.turn

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes an in-place step turn to a heading with a two-hand prop carry over travel and arrive phases, using the rigid carry declaration and its interrupt table.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/carrying/prepareHumanCarryTurn.ts#prepareHumanCarryTurn`, which emits `stepLocomote` and `custodyCarry` operations and fixed phase lengths from the authored facing and seconds. The Motion compiler solves the step turn and prop carry.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanCarrying.turn` keeps its promise: Motion template. It composes an in-place step turn to a heading with a two-hand prop carry over travel and arrive phases, using the rigid carry declaration and its interrupt table. The namespace SDK cases in `packages/motions/src/executable/cases/feature/carryingFeatures.ts` (carry-box, carry-tray, carry-lift-two-hand) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.

# src/primitives/legged/quadruped/AutoMovieMotionLegged.ts#AutoMovieMotionLegged.act

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Bind a relative pose program to a model, ground and entry, hold and exit intervals.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionLegged.act` returns one `{ type: 'leggedAct', model, table, ground, start, entry, hold, exit, program, ... }` record forwarding optional `trajectory`, `attention`, `breath` and `twitches` with zero computation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test suite `AutoMovieMotionEquine.test.ts` compiles every `AutoMovieMotionEquine` and `AutoMovieMotionEquineFace` program constructed through `AutoMovieMotionLegged.act` on `HORSE`, asserting `leggedAct` type, positive durations and verified trunk angles and displacements.

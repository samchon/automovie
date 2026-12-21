# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.rest

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Move an unloaded hind hoof forward.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquine.rest` passes two `stand` keys via `AutoMovieMotionLegged.keyed` that reach `${props.side}Hind` to `{ x: 0, y: 0, z: props.forward }` in rest space with `bears: 0`, leaving pelvis drop and support shift to the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test suite `AutoMovieMotionEquine.test.ts` builds `AutoMovieMotionEquine.rest({ ...sided(), forward: 0.05 })` in `EQUINE_ACTS` and inside the `idle` habit test, verifying its `leggedAct` type and compiling a positive-duration rig plan on `HORSE`.

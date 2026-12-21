# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.stepAside

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Step the near pair and then the far pair across one width.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquine.stepAside` calls `AutoMovieMotionLegged.act` with a single-cycle `steps` program signing `stride.x` by `props.side` and ordering near-fore, near-hind, far-fore, far-hind hoof transfers; crossing footfalls and body translation are compiler-owned.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test suite `AutoMovieMotionEquine.test.ts` builds `AutoMovieMotionEquine.stepAside({ ...sided(), lift: 0.08, width: 0.4 })` in `EQUINE_ACTS`, verifies its `leggedAct` type and compiles a positive-duration rig plan on `HORSE`.

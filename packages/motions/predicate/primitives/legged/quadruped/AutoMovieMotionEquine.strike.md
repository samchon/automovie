# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.strike

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Reach one fore hoof to a world target during a rear.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquine.strike` passes two `rear` keys (`pitch: props.pitch`) with one world-frame reach for `${props.side}Fore` to `AutoMovieMotionLegged.keyed`; forelimb reach trajectory and hind balance are compiler-owned.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test suite `AutoMovieMotionEquine.test.ts` builds `AutoMovieMotionEquine.strike({ ...sided(), pitch: 30, point: { x: 0, y: 1, z: 1 } })` in `EQUINE_ACTS`, checks its `leggedAct` type and compiles a positive-duration rig plan on `HORSE`.

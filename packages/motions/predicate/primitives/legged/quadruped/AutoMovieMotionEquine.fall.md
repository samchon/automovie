# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.fall

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Hold a side landing until the planned trajectory ends plus the specified rest, then rise.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquine.fall` returns a `leggedSpans` literal with three spans (`drop`, `trajectoryEnd` plus `still`, `rise`) and five posture keys transitioning `stand` through `lieLeft`/`lieRight` and `lie` back to `stand`; slide deceleration and roll physics are compiler-owned.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test suite `AutoMovieMotionEquine.test.ts` builds `AutoMovieMotionEquine.fall` on `horseRoute(6)` with `drop: 0.5, still: 0.5, rise: 1` in `EQUINE_ACTS`, asserts `leggedSpans` type and compiles a positive-duration rig plan on `HORSE`.

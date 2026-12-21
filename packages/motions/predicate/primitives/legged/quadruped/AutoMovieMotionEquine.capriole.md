# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.capriole

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Tuck the forelegs and kick both hind legs at the midpoint of a leap.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquine.capriole` declares three `stand` keys via `AutoMovieMotionLegged.keyed`—gathered start/end at `-props.gather` and an airborne `share: 0.5` key (`planted: []`) mapping `tuckFore` and `kick` tuples through `turnEquineLimb` without solving ballistic flight.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test suite `AutoMovieMotionEquine.test.ts` builds `AutoMovieMotionEquine.capriole` with `gather: 0.06`, `tuckFore` and `kick` folds in `EQUINE_ACTS`, checks its `leggedAct` type and compiles a positive-duration rig plan on `HORSE`.

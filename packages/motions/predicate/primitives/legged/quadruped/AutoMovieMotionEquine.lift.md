# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.lift

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Fold one limb and keep the other three planted.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquine.lift` forwards `(props, props.limb, props.fold)` to `folded`, declaring three planted hooves, zero load on `props.limb` and four joint-angle tuples via `turnEquineLimb` without solving tripod balance.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test suite `AutoMovieMotionEquine.test.ts` builds `AutoMovieMotionEquine.lift({ ...limbed(), fold: [-20, 35, 50, 0] })` in `EQUINE_ACTS`, checks its `leggedAct` type and compiles a positive-duration rig plan on `HORSE`.

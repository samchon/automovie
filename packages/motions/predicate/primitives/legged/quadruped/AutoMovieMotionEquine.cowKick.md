# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.cowKick

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Fold the specified hind leg and unload it.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquine.cowKick` delegates to `folded(props, `${props.side}Hind`, props.fold)`, emitting two `stand` keys with the named hind limb unloaded (`bears: 0`) and excluded from `planted` while leaving balance to the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test suite `AutoMovieMotionEquine.test.ts` builds `AutoMovieMotionEquine.cowKick({ ...sided(), fold: [-20, 45, 25, 0] })` in `EQUINE_ACTS`, checks its `leggedAct` type and compiles a positive-duration rig plan on `HORSE`.

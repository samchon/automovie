# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.tail

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Hold a carriage or oscillate the tail during the hold.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquine.tail` emits either two `stand` keys turning `tail` by signed `props.amplitude` (for `raised`/`clamped`) or a `keyed` program with a hold-window `z`-axis `shakes` entry (for `swish`), computing no tail kinematics locally.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test suite `AutoMovieMotionEquine.test.ts` builds `AutoMovieMotionEquine.tail({ ...phases(), carriage: 'swish', amplitude: 30, rate: 1 })` in `EQUINE_ACTS`, verifies its `leggedAct` type and compiles a positive-duration rig plan on `HORSE`.

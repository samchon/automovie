# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.twitch

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Bind a touch target and contraction to a standing interval.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquine.twitch` returns a `leggedPose` literal bracketing `[start, start + duration]` with default Essig midpoint offsets `(0.077 + 0.128) / 2` down and `(0.066 - 0.031) / 2` forward and `rise: 0.15`; skin contraction fields are computed by the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test suite `AutoMovieMotionEquine.test.ts` builds `AutoMovieMotionEquine.twitch` on `TARGET` for 1 s with `amplitude: 0.01` in `EQUINE_ACTS`, asserts `leggedPose` type and compiles a positive-duration rig plan on `HORSE`.

# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.courbette

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Advance by the stated length with each leap from the hind legs.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquine.courbette` constructs an `alternating` program via `AutoMovieMotionLegged.act` with `32.5`-degree rear and airborne `tuckHind` keys, `count: props.leaps` and `advance.length: props.length`, leaving leap arcs and landings to the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test suite `AutoMovieMotionEquine.test.ts` builds `AutoMovieMotionEquine.courbette` with `leaps: 2, length: 0.35, gather: 0.06` in `EQUINE_ACTS`, checks its `leggedAct` type and compiles a positive-duration rig plan on `HORSE`.

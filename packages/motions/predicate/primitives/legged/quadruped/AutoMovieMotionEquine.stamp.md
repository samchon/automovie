# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.stamp

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Raise a hoof and land it at the entered position.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquine.stamp` emits two `stand` keys via `AutoMovieMotionLegged.keyed` raising `props.limb` to `{ x: 0, y: props.height, z: 0 }` in rest space with `bears: 0`, leaving lift arc and impact landing to the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test suite `AutoMovieMotionEquine.test.ts` builds `AutoMovieMotionEquine.stamp({ ...limbed(), height: 0.12 })` in `EQUINE_ACTS`, verifies its `leggedAct` type and compiles a positive-duration rig plan on `HORSE`.

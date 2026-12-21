# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.setBack

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Hold the pitched stance at the stated angle.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquine.setBack` calls `AutoMovieMotionLegged.keyed` with two `{ posture: 'stand', pitch: props.pitch, stop: true }` keys at shares `0` and `1`; hock flexion and planted-hoof equilibrium belong to the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test suite `AutoMovieMotionEquine.test.ts` builds `AutoMovieMotionEquine.setBack({ ...phases(), pitch: 20 })` in `EQUINE_ACTS`, verifies its `leggedAct` type and compiles a positive-duration rig plan on `HORSE`.

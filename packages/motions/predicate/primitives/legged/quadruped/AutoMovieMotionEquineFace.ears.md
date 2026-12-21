# src/primitives/legged/quadruped/AutoMovieMotionEquineFace.ts#AutoMovieMotionEquineFace.ears

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Hold the requested local directions at either ear.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquineFace.ears` forwards `{ posture: 'stand', directions: props.ears, stop: true }` to `hold` and `AutoMovieMotionLegged.keyed`, leaving ear-joint orientation solving to the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test suite `AutoMovieMotionEquine.test.ts` (`FACE_ACTS` entry `ears`) compiles `AutoMovieMotionEquineFace.ears` with distinct left and right ear vectors as a `leggedAct` on `HORSE` with positive duration.

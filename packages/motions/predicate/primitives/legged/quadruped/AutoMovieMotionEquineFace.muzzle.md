# src/primitives/legged/quadruped/AutoMovieMotionEquineFace.ts#AutoMovieMotionEquineFace.muzzle

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Reach the muzzle toward a world point.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquineFace.muzzle` passes one world-frame reach `{ effector: 'muzzle', point: props.point, frame: 'world' }` to `hold` and `AutoMovieMotionLegged.keyed`; neck and head IK belong to the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test suite `AutoMovieMotionEquine.test.ts` (`FACE_ACTS` entry `muzzle`) compiles `AutoMovieMotionEquineFace.muzzle({ ...phases(), point: { x: 0.3, y: 0.8, z: 0.6 } })` as a `leggedAct` plan on `HORSE` with positive duration.

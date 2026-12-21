# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.campOut

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Set both hind feet back and raise the tail.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquine.campOut` emits two `stand` keys via `AutoMovieMotionLegged.keyed` placing `leftHind` and `rightHind` at `{ x: 0, y: 0, z: -props.back }` in rest space with `turns: { tail: [props.tail, 0, 0] }` and no local kinematics.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test suite `AutoMovieMotionEquine.test.ts` builds `AutoMovieMotionEquine.campOut({ ...phases(), back: 0.2, tail: 40 })` in `EQUINE_ACTS`, checks its `leggedAct` type and compiles a positive-duration rig plan on `HORSE`.

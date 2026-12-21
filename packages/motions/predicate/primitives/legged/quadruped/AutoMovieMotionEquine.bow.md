# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.bow

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Extend the selected fore hoof through a kneel.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquine.bow` passes two identical `kneel` posture keys with one rest-frame forelimb reach `{ x: 0, y: 0, z: props.stretch }` and `stop: true` to `AutoMovieMotionLegged.keyed`; limb IK and carpal ground contact are compiler-owned.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test suite `AutoMovieMotionEquine.test.ts` builds `AutoMovieMotionEquine.bow({ ...sided(), stretch: 0.3 })` in `EQUINE_ACTS`, checks its `leggedAct` type and compiles a positive-duration rig plan on `HORSE` via `playMovementRig`.

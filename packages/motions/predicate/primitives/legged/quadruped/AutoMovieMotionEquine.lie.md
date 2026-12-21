# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.lie

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Rest on the chest with an optional transfer to a side.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquine.lie` passes two `lie` keys (or three keys inserting `lieLeft`/`lieRight` at `share: 0.5` when `props.side` is given) to `AutoMovieMotionLegged.keyed` without solving recumbent bone poses locally.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test suite `AutoMovieMotionEquine.test.ts` builds `AutoMovieMotionEquine.lie({ ...phases(), side: 'left' })` in `EQUINE_ACTS`, asserts its `leggedAct` type and compiles a positive-duration rig plan on `HORSE`.

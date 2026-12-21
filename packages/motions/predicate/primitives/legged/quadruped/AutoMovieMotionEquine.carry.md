# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.carry

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Hold the supplied neck and head turns.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquine.carry` passes two `stand` keys carrying `turns: { neck: [neck, 0, 0], head: [head, 0, 0] }` and `stop: true` to `AutoMovieMotionLegged.keyed`; cervical pose interpolation and limits belong to the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test suite `AutoMovieMotionEquine.test.ts` builds `AutoMovieMotionEquine.carry({ ...phases(), neck: -25, head: -10 })` in `EQUINE_ACTS`, checks its `leggedAct` type and compiles a positive-duration rig plan on `HORSE`.

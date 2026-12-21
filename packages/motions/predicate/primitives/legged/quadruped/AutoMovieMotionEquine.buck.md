# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.buck

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Alternate the pitched buck with square stands for the stated count.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquine.buck` invokes `AutoMovieMotionLegged.act` with an `alternating` program pairing `{ posture: 'buck', pitch: -props.pitch }` and `{ posture: 'stand' }`, repeating `props.count` times after the `-props.gather` stand shift without solving kick trajectories.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test suite `AutoMovieMotionEquine.test.ts` builds `AutoMovieMotionEquine.buck({ ...phases(), gather: 0.06, pitch: 12, count: 2 })` in `EQUINE_ACTS`, checks its `leggedAct` type and compiles a positive-duration rig plan on `HORSE`.

# src/primitives/legged/quadruped/AutoMovieMotionEquineFace.ts#AutoMovieMotionEquineFace.respond

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Time a threat from a cue and response latency.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquineFace.respond` adds `props.cue + props.latency` for `start` and delegates directly to `threaten`; ear pinning, neck turn and film scheduling belong to the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test suite `AutoMovieMotionEquine.test.ts` (`FACE_ACTS` entry `respond`) compiles `AutoMovieMotionEquineFace.respond` with `cue: 0, latency: 0.2` and pinned ears as a `leggedAct` plan on `HORSE` with positive duration.

# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.hop

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Lead with both forefeet and bring the hind feet forward in sequence.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquine.hop` calls `AutoMovieMotionLegged.act` with a `steps` program (`count: props.count`, `stride: { x: 0, z: props.length }`, `lift: props.lift`) ordering paired forelegs pitched by `props.pitch` before `leftHind` and `rightHind`, with no local footfall solver.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test suite `AutoMovieMotionEquine.test.ts` compiles `hop` in `EQUINE_ACTS` as a `leggedAct` and verifies in the trunk-displacement test that `(count: 2, length: 0.2)` and `(count: 1, length: 0.3)` advance the trunk along `+Z` by `count * length` within `SITE`.

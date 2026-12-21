# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.rise

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Move from the stated lying posture through a chest rest to standing.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquine.rise` returns a `leggedSpans` literal with one span `props.end - props.start` and two or three posture keys (`lieLeft`/`lieRight` -> `lie` -> `stand`), computing only the authored interval difference.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test suite `AutoMovieMotionEquine.test.ts` builds `AutoMovieMotionEquine.rise({ ...horseSubject(), start: 0, end: 1, side: 'left' })` in `EQUINE_ACTS`, asserts `leggedSpans` type and compiles a positive-duration rig plan on `HORSE`.

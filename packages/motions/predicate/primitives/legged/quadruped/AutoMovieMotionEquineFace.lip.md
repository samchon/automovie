# src/primitives/legged/quadruped/AutoMovieMotionEquineFace.ts#AutoMovieMotionEquineFace.lip

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Curl the lip or slacken the lower jaw.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquineFace.lip` selects `turns: { lip: [-props.degrees, 0, 0] }` for `curl` or `{ jaw: [props.degrees, 0, 0] }` otherwise inside `hold`, delegating facial joint interpolation to the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test suite `AutoMovieMotionEquine.test.ts` (`FACE_ACTS` entry `lip`) compiles `AutoMovieMotionEquineFace.lip({ ...phases(), action: 'curl', degrees: 45 })` as a `leggedAct` plan on `HORSE` with positive duration.

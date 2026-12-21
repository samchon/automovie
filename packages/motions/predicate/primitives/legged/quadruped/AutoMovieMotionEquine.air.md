# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.air

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Select the pesade or levade angle and rear.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquine.air` forwards to `rear` with `pitch: 45` for `pesade` or `32.5` for `levade`, emitting only the pitched rear keys without computing balance, centre of mass or hind-limb joint torques.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test suite `AutoMovieMotionEquine.test.ts` compiles `air` in `EQUINE_ACTS` as a `leggedAct` with positive duration and verifies both `pesade` (45 degrees) and `levade` (32.5 degrees) trunk pitch rise within `ANGLE` tolerance at hold midpoint.

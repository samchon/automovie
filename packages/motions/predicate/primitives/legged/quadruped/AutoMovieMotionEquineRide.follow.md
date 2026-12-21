# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.follow

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Name the mare movement and the offset beside it.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquineRide.follow` returns a `legged` movement whose `beside` trajectory offsets `{ x: side === 'left' ? out : -out, z: -back }` from `mare`; path tracking and foal gait timing are compiler-owned.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test `equine ride follow keeps a foal beside its mare's route` in `AutoMovieMotionEquineRide.test.ts` compiles a mare and following foal (`side: 'left', out: 0.8, back: 1.5`), checking lateral and trailing offsets at `t = 1`.

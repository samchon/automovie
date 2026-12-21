# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.cut

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Name the cow movement, watch target and response delay, with hind support at reversal.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquineRide.cut` returns a `legged` movement declaring a world-frame `beside` trajectory following `cow` with `delay`, haunches reversal (`leftHind`/`rightHind` pivot, `head`/`neck`/`trunk` lead) and `attention` on `['neck', 'head']`, solving no pursuit kinematics locally.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test `equine ride cut follows the cow at the authored offset` in `AutoMovieMotionEquineRide.test.ts` compiles a cow and cutting horse with `offset: { x: 0.7, z: 0.2 }` and `delay: 0.2`, checking lateral offset at `t = 1`.

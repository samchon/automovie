# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.lame

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Declare excursion of the head or pelvis and the observed withers coupling.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquineRide.lame` maps fore-limb vs hind-limb `excursion` and optional `nod` into `{ limb, head, pelvis, withers: -0.55 }` using Rhodin et al.'s coupling ratio; gait asymmetry integration belongs to the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test `equine ride lame compiles a lame movement that differs from a sound walk` in `AutoMovieMotionEquineRide.test.ts` compares sound and `leftFore` lame (`excursion: 0.024`) walks across five timestamps and verifies differing link poses.

# src/primitives/legged/quadruped/AutoMovieMotionLegged.ts#AutoMovieMotionLegged.keyed

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Declare postures by share of the hold with an optional gather key.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionLegged.keyed` forwards `props` and `{ type: 'keyed', keys, ...(gather === undefined ? {} : { gather }) }` directly to `AutoMovieMotionLegged.act` without resolving key timestamps or interpolating postures.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test suite `AutoMovieMotionEquine.test.ts` compiles keyed equine acts (`rear`, `shift`, `spin`, `air`, `bow`, `kneel`, `lie`, `carry`, `ears`, `muzzle`) produced via `AutoMovieMotionLegged.keyed`, verifying compiled intervals and target trunk pitch, shift and yaw.

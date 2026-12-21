# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.baulk

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Brace back and down.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquine.baulk` forwards to `shift` with `{ x: 0, y: -props.drop, z: -props.back }`, performing only sign negation on authored offsets while leaving four-hoof ground support to the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test suite `AutoMovieMotionEquine.test.ts` compiles `baulk` in `EQUINE_ACTS` as a `leggedAct` and verifies in the trunk-displacement test that `drop: 0.02, back: 0.12` moves the trunk back (`z < -SITE`) and down (`y < 0`) with lateral drift within `SITE`.

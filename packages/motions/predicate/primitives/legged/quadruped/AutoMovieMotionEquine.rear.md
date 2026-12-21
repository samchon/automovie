# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.rear

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Gather and lift the forehand over the hind feet.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquine.rear` calls `AutoMovieMotionLegged.keyed` with two `rear` posture keys at `props.pitch` and a gather key `{ posture: 'stand', shift: { x: 0, y: -props.gather, z: 0 } }`, leaving forehand elevation and hind support to the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test suite `AutoMovieMotionEquine.test.ts` compiles `rear` in `EQUINE_ACTS` as a `leggedAct` and verifies in the trunk-pose test that `pitch: 30` and `pitch: 15` raise the trunk's forward axis by the authored angle within `ANGLE` tolerance at hold midpoint.

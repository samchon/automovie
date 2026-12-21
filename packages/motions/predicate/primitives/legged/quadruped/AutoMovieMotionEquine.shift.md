# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.shift

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Hold the authored displacement over four planted hooves.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquine.shift` passes two `{ posture: 'stand', shift: props.shift }` keys at shares `0` and `1` to `AutoMovieMotionLegged.keyed`; four-limb IK over the planted hooves is solved by the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test suite `AutoMovieMotionEquine.test.ts` compiles `shift` in `EQUINE_ACTS` as a `leggedAct` and verifies in the trunk-displacement test that two distinct shift vectors move the trunk by the requested displacement within `SITE` at hold midpoint.

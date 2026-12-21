# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.kneel

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Enter a kneel, hold it and stand again.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquine.kneel` passes only two `{ posture: 'kneel', stop: true }` keys at shares `0` and `1` to `AutoMovieMotionLegged.keyed`, delegating limb folding and ground contact to the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test suite `AutoMovieMotionEquine.test.ts` builds `AutoMovieMotionEquine.kneel(phases())` in `EQUINE_ACTS`, verifies its `leggedAct` type and compiles a positive-duration rig plan on `HORSE`.

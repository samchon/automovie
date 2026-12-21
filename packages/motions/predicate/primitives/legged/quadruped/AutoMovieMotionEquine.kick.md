# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.kick

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Reach both hind hooves to world targets during a buck.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquine.kick` passes two `buck` keys (`pitch: -props.pitch`) with world-frame reaches for `leftHind` and `rightHind` from `props.points` to `AutoMovieMotionLegged.keyed`; hind-leg IK and forehand support are compiler-owned.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test suite `AutoMovieMotionEquine.test.ts` builds `AutoMovieMotionEquine.kick` with `pitch: 15` and bilateral world targets in `EQUINE_ACTS`, checks its `leggedAct` type and compiles a positive-duration rig plan on `HORSE`.

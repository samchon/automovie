# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.shake

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Oscillate neck and trunk over the whole act.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquine.shake` calls `AutoMovieMotionLegged.act` with empty `keys` and two `act`-window `shakes` records targeting `['neck']` and `['trunk']` at `props.rate`, leaving oscillation waveforms to the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test suite `AutoMovieMotionEquine.test.ts` builds `AutoMovieMotionEquine.shake({ ...phases(), neck: 25, trunk: 6, rate: 3 })` in `EQUINE_ACTS`, asserts its `leggedAct` type and compiles a positive-duration rig plan on `HORSE`.

# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.scramble

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Declare the length, limb lifts and fold of each bound.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquineRide.scramble` returns `{ type: 'bound', ...window, length: bound }` directly without computing bank-climbing trajectories or limb lifts locally.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test `equine ride scramble compiles the bounding climb` in `AutoMovieMotionEquineRide.test.ts` attaches `scramble` (`bound: 0.8, fold: 40` and per-limb lifts) to a walking horse and verifies positive compiled duration.

# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.scramble

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a legged bound summary scrambling up a steep bank by paired fore and hind bounds; the compiler solves the climbing motion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Writes literal lift shares for each limb, fold 40 and the authored bound length into a bound record, without computing limb trajectories.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionEquineRide.scramble: Returns a legged bound summary scrambling up a steep bank by paired fore and hind bounds; the compiler solves the climbing motion. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.test.ts` ("equine ride scramble compiles the bounding climb") exercises `AutoMovieMotionEquineRide.scramble` directly and asserts that equine ride scramble compiles the bounding climb.

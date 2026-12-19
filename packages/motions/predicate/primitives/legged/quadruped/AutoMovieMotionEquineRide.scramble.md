# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.scramble

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a legged bound summary scrambling up a steep bank by paired fore and hind bounds; the compiler solves the climbing motion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Writes literal lift shares for each limb, fold 40 and the authored bound length into a bound record, without computing limb trajectories.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionEquineRide.scramble` keeps its promise: Returns a legged bound summary scrambling up a steep bank by paired fore and hind bounds; the compiler solves the climbing motion. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.

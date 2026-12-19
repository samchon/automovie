# src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.dock

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement declaring orbital pull states at start, corridor entry and contact; the compiler solves rendezvous and closing motion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds three literal states from the authored port, axis, distances, speeds, times and optional attitude, with no relative-motion algebra.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionSpacecraft.dock` keeps its promise: Returns an entity movement declaring orbital pull states at start, corridor entry and contact; the compiler solves rendezvous and closing motion. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.

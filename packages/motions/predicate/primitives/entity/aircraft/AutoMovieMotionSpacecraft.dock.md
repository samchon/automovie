# src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.dock

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement declaring orbital pull states at start, corridor entry and contact; the compiler solves rendezvous and closing motion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds three literal states from the authored port, axis, distances, speeds, times and optional attitude, with no relative-motion algebra.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionSpacecraft.dock: Returns an entity movement declaring orbital pull states at start, corridor entry and contact; the compiler solves rendezvous and closing motion. The public SDK test `packages/motions/src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.test.ts` ("dock reaches the port at contact along the approach axis") exercises `AutoMovieMotionSpacecraft.dock` directly and asserts that dock reaches the port at contact along the approach axis.

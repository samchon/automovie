# src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.hammock

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an unpumped swing movement for a loaded hammock about its fixed anchor line; the compiler integrates the pendulum motion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Calls swing with pumps set to zero and increment zero, forwarding the hammock's authored start and swing settings without solving the sway.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionFixture.hammock` keeps its promise: Returns an unpumped swing movement for a loaded hammock about its fixed anchor line; the compiler integrates the pendulum motion. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.

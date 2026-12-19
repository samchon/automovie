# src/primitives/entity/aircraft/AutoMovieMotionAircraft.ts#AutoMovieMotionAircraft.along

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement with an authored trajectory course and optional cruise propeller; the compiler fits the trajectory motion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds the literal trajectory course from props and attaches declarePropeller's single cruise rate key when a propeller is named.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionAircraft.along` keeps its promise: Returns an entity movement with an authored trajectory course and optional cruise propeller; the compiler fits the trajectory motion. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.

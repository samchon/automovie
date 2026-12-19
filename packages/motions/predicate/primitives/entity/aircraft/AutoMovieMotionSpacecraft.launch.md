# src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.launch

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement declaring an ascent course from the pad with stages and pitch-over; the compiler plans the launch trajectory.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Spreads the authored course object into a literal ascent command, performing no pad, thrust or attitude calculation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionSpacecraft.launch` keeps its promise: Returns an entity movement declaring an ascent course from the pad with stages and pitch-over; the compiler plans the launch trajectory. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.

# src/primitives/entity/vehicle/AutoMovieMotionSail.ts#AutoMovieMotionSail.turn

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement declaring a sailing tack or jibe through the wind with an authored turn; the compiler solves the turning hull.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Delegates to steady with the authored turn fields intact, adding no wind-angle or curve computation.

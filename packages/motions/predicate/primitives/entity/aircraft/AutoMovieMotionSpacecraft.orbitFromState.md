# src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.orbitFromState

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement declaring an orbit entered from an authored position and velocity state; the compiler derives orbital motion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Forwards the state, epoch and mu fields into the literal orbit entry without converting coordinates or solving elements.

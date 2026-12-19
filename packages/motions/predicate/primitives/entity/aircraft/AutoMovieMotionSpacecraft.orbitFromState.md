# src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.orbitFromState

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement declaring an orbit entered from an authored position and velocity state; the compiler derives orbital motion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Forwards the state, epoch and mu fields into the literal orbit entry without converting coordinates or solving elements.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionSpacecraft.orbitFromState: Returns an entity movement declaring an orbit entered from an authored position and velocity state; the compiler derives orbital motion. The public SDK test `packages/motions/src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.test.ts` ("orbitFromState derives the coast from the authored entry state") exercises `AutoMovieMotionSpacecraft.orbitFromState` directly and asserts that orbitFromState derives the coast from the authored entry state.

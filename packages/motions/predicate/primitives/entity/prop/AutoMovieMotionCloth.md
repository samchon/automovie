# src/primitives/entity/prop/AutoMovieMotionCloth.ts#AutoMovieMotionCloth.capsuleExchange

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One rigid body and one pinned cloth are put in the same scene so that each may push the other. The exchange of momentum between them happens in the compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The capsule takes the cloth's own start, so both begin together. No force is guessed.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A capsule thrown at a patch must move the free corner and get less far than it would alone. Garments worn by a person are not tested through this call.

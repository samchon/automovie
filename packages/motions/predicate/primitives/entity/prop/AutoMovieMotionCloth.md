# src/primitives/entity/prop/AutoMovieMotionCloth.ts#AutoMovieMotionCloth.capsuleExchange

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One rigid body and one pinned cloth are put in the same scene so that each may push the other. The exchange of momentum between them happens in the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The capsule takes the cloth's own start, so both begin together. No force is guessed.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A capsule thrown at a pinned patch moves its free corner, further when it is faster, gets less far than it would alone and leaves the pinned corners in place. A pin on a particle the patch lacks is refused.

- satisfied: true

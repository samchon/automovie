# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.sheathe

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a mate movement declaring the blade seated in the carrier along the authored socket line; the compiler solves insertion and withdrawal.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Constructs the literal socket seat record from the carrier, blade and params references without placing either prop.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionProp.sheathe: Returns a mate movement declaring the blade seated in the carrier along the authored socket line; the compiler solves insertion and withdrawal. The public SDK test `packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.test.ts` ("sheathe seats a blade in the carrier and reports the staged pair") exercises `AutoMovieMotionProp.sheathe` directly and asserts that sheathe seats a blade in the carrier and reports the staged pair.

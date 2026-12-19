# src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.sponge

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the standing performer's insertion and withdrawal of the held sponge head in the prop muzzle socket; the compiler solves the reach and stroke.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Calls bore, which fills the literal insert operation with default sponge tip, muzzle socket and withdraw true before delegating to Affordance.operate, reading no bore geometry.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCannon.sponge: Composes the standing performer's insertion and withdrawal of the held sponge head in the prop muzzle socket; the compiler solves the reach and stroke. The public SDK test `packages/motions/src/templates/cannon/AutoMovieMotionHumanCannon.test.ts` ("cannon-${kind}", kind `sponge`) exercises `AutoMovieMotionHumanCannon.sponge` through the compiled cannon feature case.

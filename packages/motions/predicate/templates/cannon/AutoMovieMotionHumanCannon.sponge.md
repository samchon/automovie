# src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.sponge

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the standing performer's insertion and withdrawal of the held sponge head in the prop muzzle socket; the compiler solves the reach and stroke.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Calls bore, which fills the literal insert operation with default sponge tip, muzzle socket and withdraw true before delegating to Affordance.operate, reading no bore geometry.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanCannon.sponge` keeps its promise: Composes the standing performer's insertion and withdrawal of the held sponge head in the prop muzzle socket; the compiler solves the reach and stroke. The SDK case `cannon-sponge` in `packages/motions/src/templates/cannon/AutoMovieMotionHumanCannon.test.ts` exercises the staff in the hand, its sponge head meeting the muzzle at `strokeStart`, the bore stroke and withdrawal order and hold, and the shared motion bounds of joint limits, clearance, continuity and determinism.

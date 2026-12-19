# src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.sponge

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the standing performer's insertion and withdrawal of the held sponge head in the prop muzzle socket; the compiler solves the reach and stroke.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Calls bore, which fills the literal insert operation with default sponge tip, muzzle socket and withdraw true before delegating to Affordance.operate, reading no bore geometry.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCannon.sponge: Composes the standing performer's insertion and withdrawal of the held sponge head in the prop muzzle socket; the compiler solves the reach and stroke. The SDK test file `packages/motions/src/templates/cannon/AutoMovieMotionHumanCannon.test.ts` plays the feature case `cannon-sponge`. An average performer stands beside the stock field gun's muzzle, facing it, and takes a stage sponge-rammer by its `shaft`, first in the right hand and then in the left, where it lies at working height. The performer then plays `sponge` with the right hand. The case requires `ready`, `strokeStart`, `stroke`, `strokeEnd` and `relax` in order, the right hand to grip the rammer from `strokeStart` to `relax`, and the rammer's `sponge` head to meet the gun's `muzzle` within the site tolerance at `strokeStart`.

# src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.ram

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the held rammer head's insertion down the muzzle and withdrawal; the compiler solves the bore stroke and contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Calls bore with the literal rammer head choice, which fills default tip, socket and withdraw fields before delegating to Affordance.operate without reading the bore.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCannon.ram: Composes the held rammer head's insertion down the muzzle and withdrawal; the compiler solves the bore stroke and contact. The SDK test file `packages/motions/src/templates/cannon/AutoMovieMotionHumanCannon.test.ts` plays the feature case `cannon-ram`. An average performer stands beside the stock field gun's muzzle, facing it, and takes a stage sponge-rammer by its `shaft`, first in the right hand and then in the left, where it lies at working height. The performer then plays `ram` with the right hand. The case requires `ready`, `strokeStart`, `stroke`, `strokeEnd` and `relax` in order, the right hand to grip the rammer from `strokeStart` to `relax`, and the rammer's `rammer` head to meet the gun's `muzzle` within the site tolerance at `strokeStart`.

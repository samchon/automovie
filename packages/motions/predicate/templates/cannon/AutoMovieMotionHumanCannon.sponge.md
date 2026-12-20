# src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.sponge

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Delegates to `AutoMovieMotionHumanAffordance.operate` with a withdrawing `insert` operation carrying the held rammer's `sponge` tip into the gun's `muzzle` socket, publishing `ready`, `strokeStart`, `stroke`, `strokeEnd` and `relax`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Forwards only the authored gun, rammer, socket, tip, optional depth, hand, manner and balance fields into the affordance insert declaration; the compiler resolves bore depth, reach timing and arm trajectories.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The runtime case `cannon-sponge` in `packages/motions/src/templates/cannon/AutoMovieMotionHumanCannon.test.ts` compiles `AutoMovieMotionHumanCannon.sponge` through `AutoMovieCompiler` and checks the `ready` through `relax` event order, continuous right-hand grip on `rammer`, and `sponge`-to-`muzzle` alignment at `strokeStart`.

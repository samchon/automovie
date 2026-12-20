# src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.ram

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Delegates to `AutoMovieMotionHumanAffordance.operate` with a withdrawing `insert` operation driving the held staff's `rammer` head into the gun's `muzzle` socket and keeping the staff held through `relax`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Assembles the authored bore-insert parameters with default `"rammer"` tip and `"muzzle"` socket into a pure affordance declaration without solving insertion travel, stroke length or posture.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The runtime case `cannon-ram` in `packages/motions/src/templates/cannon/AutoMovieMotionHumanCannon.test.ts` compiles `AutoMovieMotionHumanCannon.ram` through `AutoMovieCompiler` and checks the `ready`, `strokeStart`, `stroke`, `strokeEnd` and `relax` order, retained right-hand grip on `rammer`, and `rammer`-to-`muzzle` contact at `strokeStart`.

# src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.composeDrill

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Joins the five crew stations' sponge, load, ram, prime, point and fire chains in causal cue order through prepareCannonDrillChain; the compiler schedules the drill.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Builds literal chain play and sync nodes plus a parallel AutoMovieMotionChain from authored anchors and scene params, rejecting only duplicate subjects and computing no timing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCannon.composeDrill: Joins the five crew stations' sponge, load, ram, prime, point and fire chains in causal cue order through prepareCannonDrillChain; the compiler schedules the drill. The SDK test file `packages/motions/src/templates/cannon/AutoMovieMotionHumanCannon.test.ts` plays the feature case `cannon-compose-drill`. Five average performers stand at the stock field gun's muzzle, vent, handspike and lanyard. n1 has taken the sponge-rammer by its shaft in both hands, n2 the cartridge, and n3 the priming wire. The case plays the composition that `composeDrill` returns from their chains. It requires the causal order: n1's sponge `ready` and `relax`, n2's load `placed`, n1's ram `ready`, n3's prime `ready`, the gunner's point `ready` and n4's lanyard `ready`. It also requires n4's right hand to grip the gun at that `ready`. The test "refuses one performer taking two crew stations" gives n1's subject to the n2 station's chain, and requires `composeDrill` to throw "one performer takes two cannon crew stations: n1".

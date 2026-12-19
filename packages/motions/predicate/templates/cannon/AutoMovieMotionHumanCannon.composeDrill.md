# src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.composeDrill

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Joins the five crew stations' sponge, load, ram, prime, point and fire chains in causal cue order through prepareCannonDrillChain; the compiler schedules the drill.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Builds literal chain play and sync nodes plus a parallel AutoMovieCoreChain from authored anchors and scene params, rejecting only duplicate subjects and computing no timing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCannon.composeDrill: Joins the five crew stations' sponge, load, ram, prime, point and fire chains in causal cue order through prepareCannonDrillChain; the compiler schedules the drill. The public SDK test `packages/motions/src/templates/cannon/AutoMovieMotionHumanCannon.test.ts` ("refuses one performer taking two crew stations") exercises `AutoMovieMotionHumanCannon.composeDrill` directly and asserts that refuses one performer taking two crew stations.

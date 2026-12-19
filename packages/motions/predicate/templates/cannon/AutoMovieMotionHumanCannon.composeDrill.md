# src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.composeDrill

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Joins the five crew stations' sponge, load, ram, prime, point and fire chains in causal cue order through prepareCannonDrillChain; the compiler schedules the drill.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Builds literal chain play and sync nodes plus a parallel AutoMovieCoreChain from authored anchors and scene params, rejecting only duplicate subjects and computing no timing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanCannon.composeDrill` keeps its promise: Joins the five crew stations' sponge, load, ram, prime, point and fire chains in causal cue order through prepareCannonDrillChain; the compiler schedules the drill. The SDK case `cannon-compose-drill` in `packages/motions/src/templates/cannon/AutoMovieMotionHumanCannon.test.ts` exercises the five stations' sponge, load, ram, prime, point and lanyard interlock order and gun contact, and the SDK refusal test `refuses one performer taking two crew stations` exercises the duplicate-station throw, with the shared motion bounds of joint limits, clearance, continuity and determinism.

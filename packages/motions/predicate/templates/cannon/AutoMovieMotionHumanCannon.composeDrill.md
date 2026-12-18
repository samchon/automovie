# src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.composeDrill

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Joins the five crew stations' sponge, load, ram, prime, point and fire chains in causal cue order through prepareCannonDrillChain; the compiler schedules the drill.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Builds literal chain play and sync nodes plus a parallel AutoMovieCoreChain from authored anchors and scene params, rejecting only duplicate subjects and computing no timing.

# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.relayPass

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the relay pass run, reach, pass and back phases with an offered or pushed hand goal, optional baton transfer to the partner and zone stay-between condition; the compiler solves the handover timing and reach.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playRelayPass, which writes literal offered or pushed targets from authored palm offsets or partner sites and builds the transport, transfer and zone records, without computing the pass.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanSport.relayPass` keeps its promise: Composes the relay pass run, reach, pass and back phases with an offered or pushed hand goal, optional baton transfer to the partner and zone stay-between condition; the compiler solves the handover timing and reach. The SDK test coverage in `packages/motions/src/executable/cases/feature/relayFeatures.ts` (relayFeatures) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.

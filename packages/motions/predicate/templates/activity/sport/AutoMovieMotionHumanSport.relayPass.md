# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.relayPass

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the relay pass run, reach, pass and back phases with an offered or pushed hand goal, optional baton transfer to the partner and zone stay-between condition; the compiler solves the handover timing and reach.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playRelayPass, which writes literal offered or pushed targets from authored palm offsets or partner sites and builds the transport, transfer and zone records, without computing the pass.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSport.relayPass: Composes the relay pass run, reach, pass and back phases with an offered or pushed hand goal, optional baton transfer to the partner and zone stay-between condition; the compiler solves the handover timing and reach. The concrete case `sport-relay-pass` in `packages/motions/src/executable/cases/feature/relayFeatures.ts` exercises `AutoMovieMotionHumanSport.relayPass` through the public motion composition.

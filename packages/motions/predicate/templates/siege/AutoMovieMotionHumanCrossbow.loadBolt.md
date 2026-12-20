# src/templates/siege/AutoMovieMotionHumanCrossbow.ts#AutoMovieMotionHumanCrossbow.loadBolt

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Delegates to `AutoMovieMotionHumanHandling.putDown` as a socket mount placing the held bolt's `nock` onto the crossbow's `nock` site and releasing the loading hand.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Forwards only the authored `crossbow`, `bolt` and `hand` identifiers into the `putDown` declaration with fixed `"nock"` receiver and via site ids; the compiler owns placement approach, seating and opening timing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The runtime case `loadBolt seats the bolt nock on the crossbow nock and releases the hand` in `packages/motions/src/templates/siege/AutoMovieMotionHumanCrossbow.test.ts` compiles `AutoMovieMotionHumanCrossbow.loadBolt` through `AutoMovieCompiler` and verifies `placed < release`, `bolt.nock` meeting `crossbow.nock` at film end and cleared right-hand grip.

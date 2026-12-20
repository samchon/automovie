# src/templates/archery/AutoMovieMotionHumanArchery.ts#AutoMovieMotionHumanArchery.nock

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes an entered-posture overlay through `rangedPlay` pairing bow-hand and arrow-hand `Reach.arm` goals at a chest-proportional frame, carrying both props until `release`, transferring arrow custody onto the bow's `nock` mount at `release` and relaxing the drawing hand.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Declares proportional arm-length chest coordinates, symbolic `holder` side resolution and compiler `grip.load` and `grip.open` defaults when optional `duration` or `hold` is omitted, without solving arm kinematics or string contact.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The runtime case `nock seats the arrow nock on the bow nock and transfers custody` in `packages/motions/src/templates/archery/AutoMovieMotionHumanArchery.test.ts` compiles `AutoMovieMotionHumanArchery.nock` through `AutoMovieCompiler` and checks `nocked` before `release` plus `arrow.nock` meeting `bow.nock` within site tolerance at `release`.

# src/primitives/entity/aquatic/AutoMovieMotionWave.ts#AutoMovieMotionWave.spray

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a fluid movement declaring spray over a placed water patch from an authored cue; the compiler stages the spray.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Forwards the spray props into the literal fluid record, performing no particle or water-surface calculation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionWave.spray: Returns a fluid movement declaring spray over a placed water patch from an authored cue; the compiler stages the spray. The public SDK test `packages/motions/src/primitives/entity/aquatic/AutoMovieMotionWave.test.ts` ("spray advances the authored fluid domain with its spray emitter") exercises `AutoMovieMotionWave.spray` directly and asserts that spray advances the authored fluid domain with its spray emitter.

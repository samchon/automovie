# src/primitives/entity/aquatic/AutoMovieMotionWave.ts#AutoMovieMotionWave.spray

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a fluid movement declaring spray over a placed water patch from an authored cue; the compiler stages the spray.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Forwards the spray props into the literal fluid record, performing no particle or water-surface calculation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionWave.spray` keeps its promise: Returns a fluid movement declaring spray over a placed water patch from an authored cue; the compiler stages the spray. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.

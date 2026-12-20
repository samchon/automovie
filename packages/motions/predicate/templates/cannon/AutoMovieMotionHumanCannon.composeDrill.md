# src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.composeDrill

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Interlocks the five gun-crew chains with explicit `join` and `instant` syncs so `n1` sponges, `n2` loads, `n1` rams, `n3` optionally covers the vent and primes, `gunner` points and `n4` pulls the lanyard (optionally pinned to an authored command cue).

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Enforces distinct crew subjects and attaches only symbolic anchor ids, `join` starts and optional `instant` or command pins to the five station chains; the compiler resolves all phase schedules and causal times.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The runtime case `cannon-compose-drill` and refusal case in `packages/motions/src/templates/cannon/AutoMovieMotionHumanCannon.test.ts` compile `AutoMovieMotionHumanCannon.composeDrill` through `AutoMovieCompiler`, verify the seven-cue causal sequence and `n4`'s grip on the gun at `pullLanyard.ready`, and verify throwing when one performer occupies two stations.

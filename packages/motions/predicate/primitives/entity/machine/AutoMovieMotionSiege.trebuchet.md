# src/primitives/entity/machine/AutoMovieMotionSiege.ts#AutoMovieMotionSiege.trebuchet

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns the trebuchet's engine movement declaring cock, pin and lever travels and the stone's projectile movement launched from the pouch; the compiler simulates the throw and flight.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Packs authored track windows, mechanics values and launch references into lever and projectile declarations, without computing arm or stone motion.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionSiege.trebuchet: Returns the trebuchet's engine movement declaring cock, pin and lever travels and the stone's projectile movement launched from the pouch; the compiler simulates the throw and flight. The public SDK test `packages/motions/src/primitives/entity/machine/AutoMovieMotionSiege.test.ts` ("trebuchet winds, releases and launches its stone") exercises `AutoMovieMotionSiege.trebuchet` directly and asserts that trebuchet winds, releases and launches its stone.

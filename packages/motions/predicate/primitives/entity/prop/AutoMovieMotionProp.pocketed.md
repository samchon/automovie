# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.pocketed

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns the deck movement with an added crossing watch for credited balls and pocket mouths; the compiler reports pocket crossings.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Appends the literal crossing watch record listing authored balls and pockets, without evaluating ball paths.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionProp.pocketed: Returns the deck movement with an added crossing watch for credited balls and pocket mouths; the compiler reports pocket crossings. The public SDK test `packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.test.ts` ("pocketed watches the credited balls at the deck pockets") exercises `AutoMovieMotionProp.pocketed` directly and asserts that pocketed watches the credited balls at the deck pockets.

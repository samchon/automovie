# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.toppled

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns the deck movement with an added toppling watch over the named pins; the compiler reports which pins fall and when.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Appends a literal toppling watch record to the deck's existing watch list, checking no pin contacts.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionProp.toppled: Returns the deck movement with an added toppling watch over the named pins; the compiler reports which pins fall and when. The public SDK test `packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.test.ts` ("toppled reports the named standing pins from the deck") exercises `AutoMovieMotionProp.toppled` directly and asserts that toppled reports the named standing pins from the deck.

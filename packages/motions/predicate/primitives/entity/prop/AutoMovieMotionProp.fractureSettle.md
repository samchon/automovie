# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.fractureSettle

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a rigid movement declaring the same floor fall as fractureFall without authored friction; the compiler brings each piece to rest on contact.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Delegates directly to fractureFall with the authored omit-friction fields, adding no contact or settling computation of its own.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionProp.fractureSettle: Returns a rigid movement declaring the same floor fall as fractureFall without authored friction; the compiler brings each piece to rest on contact. The public SDK test `packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.test.ts` ("fractureSettle brings each piece to rest where it meets the floor") exercises `AutoMovieMotionProp.fractureSettle` directly and asserts that fractureSettle brings each piece to rest where it meets the floor.

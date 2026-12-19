# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.fractureSettle

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a rigid movement declaring the same floor fall as fractureFall without authored friction; the compiler brings each piece to rest on contact.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Delegates directly to fractureFall with the authored omit-friction fields, adding no contact or settling computation of its own.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionProp.fractureSettle` keeps its promise: Returns a rigid movement declaring the same floor fall as fractureFall without authored friction; the compiler brings each piece to rest on contact. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.

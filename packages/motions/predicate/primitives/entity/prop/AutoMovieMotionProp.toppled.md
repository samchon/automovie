# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.toppled

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns the deck movement with an added toppling watch over the named pins; the compiler reports which pins fall and when.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Appends a literal toppling watch record to the deck's existing watch list, checking no pin contacts.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionProp.toppled` keeps its promise: Returns the deck movement with an added toppling watch over the named pins; the compiler reports which pins fall and when. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.

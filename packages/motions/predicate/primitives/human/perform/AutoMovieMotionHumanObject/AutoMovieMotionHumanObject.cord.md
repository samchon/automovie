# src/primitives/human/perform/AutoMovieMotionHumanObject.ts#AutoMovieMotionHumanObject.cord

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a soft cord prop hung between the ends of a span on an owner's model; the Motion compiler solves the cord's sag, contacts and motion within its length.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns a literal prop record whose `soft` field names the cord's owner, span, mass and contact data; no shape or position is computed.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanObject.cord: Motion primitive. It declares a soft cord prop hung between the ends of a span on an owner's model; the Motion compiler solves the cord's sag, contacts and motion within its length. The public SDK test `packages/motions/src/primitives/human/perform/AutoMovieMotionHumanObject.test.ts` ("object cord builds a soft cord prop on the owner") exercises `AutoMovieMotionHumanObject.cord` directly and asserts that object cord builds a soft cord prop on the owner.

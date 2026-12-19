# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.thread

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a limb passing through or withdrawing from a garment opening between the named instants; the Motion compiler solves the limb path and the opening contact.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper; it returns the literal `reachThread` operation with its props unchanged.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanReach.thread: Motion primitive. It declares a limb passing through or withdrawing from a garment opening between the named instants; the Motion compiler solves the limb path and the opening contact. The public SDK test `packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.test.ts` ("reach thread keeps the limb, opening and crossing direction") exercises `AutoMovieMotionHumanReach.thread` directly and asserts that reach thread keeps the limb, opening and crossing direction.

# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.share

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares one prop path while several hands hold it, each hand with its site and interval; the Motion compiler coordinates the holders on the shared prop trajectory.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `custodyShare` operation carrying the prop, holders and poses.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanCustody.share: Motion primitive. It declares one prop path while several hands hold it, each hand with its site and interval; the Motion compiler coordinates the holders on the shared prop trajectory. The public SDK test `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.test.ts` ("custody share keeps the holders and the shared path") exercises `AutoMovieMotionHumanCustody.share` directly and asserts that custody share keeps the holders and the shared path.

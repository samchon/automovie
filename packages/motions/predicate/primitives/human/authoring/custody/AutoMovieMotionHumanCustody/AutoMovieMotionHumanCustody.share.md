# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.share

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares one prop path while several hands hold it, each hand with its site and interval; the Motion compiler coordinates the holders on the shared prop trajectory.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `custodyShare` operation carrying the prop, holders and poses.

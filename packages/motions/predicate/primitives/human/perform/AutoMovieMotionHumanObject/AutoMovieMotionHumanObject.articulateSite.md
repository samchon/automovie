# src/primitives/human/perform/AutoMovieMotionHumanObject.ts#AutoMovieMotionHumanObject.articulateSite

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It hands the prop's articulation provider and site reader to the compiler entry point `AutoMovieMotionObjectCompiler.articulateSite`. That entry point selects the reader the film reads an articulated prop's sites with, and the primitive returns it unchanged.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanObject.articulateSite only forwards the prop to `AutoMovieMotionObjectCompiler.articulateSite`; it computes no transform, pose or geometry.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanObject.articulateSite returns the prop's explicit site reader when it has one, the articulation provider's site reader otherwise, and none for a prop with neither. The public SDK test "object articulateSite selects the explicit reader before the articulation site" in `packages/motions/src/primitives/human/perform/AutoMovieMotionHumanObject.test.ts` checks each of these three cases by the identity of the returned reader.

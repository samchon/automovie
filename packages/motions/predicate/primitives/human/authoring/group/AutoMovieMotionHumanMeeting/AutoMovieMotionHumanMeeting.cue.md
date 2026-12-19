# src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.cue

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a cue for an entity to answer with its own movement, moving no body part; the Motion compiler publishes the cue for the target entity's movement to consume.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and wraps the supplied props in the literal `cue` operation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanMeeting.cue: Motion primitive. It declares a cue for an entity to answer with its own movement, moving no body part; the Motion compiler publishes the cue for the target entity's movement to consume. The public SDK test `packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.test.ts` ("a cue reaches the cued entity") exercises `AutoMovieMotionHumanMeeting.cue` directly and asserts that a cue reaches the cued entity.

# src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.pressFacing

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns an aimed frame target whose palm faces the named site along the performer's heading; the Motion compiler aligns the hand frame with that live target.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper; the target is literal frame data consisting of the site reference, a constant upward offset transform and a root roll rule, with no pose or geometry computation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanHand.pressFacing: Motion primitive. It returns an aimed frame target whose palm faces the named site along the performer's heading; the Motion compiler aligns the hand frame with that live target. The public SDK test `packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.test.ts` ("hand pressFacing builds an aimed press frame with the authored offset") exercises `AutoMovieMotionHumanHand.pressFacing` directly and asserts that hand pressFacing builds an aimed press frame with the authored offset.

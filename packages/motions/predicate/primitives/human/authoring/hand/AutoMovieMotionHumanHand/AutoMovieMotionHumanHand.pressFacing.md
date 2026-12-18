# src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.pressFacing

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns an aimed frame target whose palm faces the named site along the performer's heading; the Motion compiler aligns the hand frame with that live target.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper; the target is literal frame data consisting of the site reference, a constant upward offset transform and a root roll rule, with no pose or geometry computation.

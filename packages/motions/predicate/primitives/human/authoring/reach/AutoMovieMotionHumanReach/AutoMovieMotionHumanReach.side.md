# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.side

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a sided operation with a strain rule and the left and right alternatives; the Motion compiler compares the goals and chooses the hand.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the `sided` operation carrying the given rule and both declared alternatives.

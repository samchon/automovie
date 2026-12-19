# src/primitives/human/authoring/pose/AutoMovieMotionHumanDuck.ts#AutoMovieMotionHumanDuck.bowJoints

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the fresh list of trunk-and-head bones the duck bows, the literal bones spine through head; the Motion compiler bends those joints.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanDuck.bowJoints allocates a literal bone-name array and calls no helper, so it holds only the action's own joint list for the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanDuck.bowJoints declares: Returns a fresh proximal-to-distal trunk and head bone list for bowing under an obstacle edge. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanDuck.test.ts ("bowJoints returns a fresh proximal-to-distal trunk and head bone list") checks the list begins at spine, ends at head, has no duplicates, every bone's parent is the preceding bone, and mutating a returned list does not change a later call.

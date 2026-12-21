# src/primitives/human/authoring/pose/AutoMovieMotionHumanDuck.ts#AutoMovieMotionHumanDuck.bowJoints

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the fresh list of trunk-and-head bones the duck bows, the literal bones spine through head; the Motion compiler bends those joints.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanDuck.bowJoints allocates a literal bone-name array and calls no helper, so it holds only the action's own joint list for the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"bowJoints lists a fresh chain from spine up to head, each joint the parent of the next"` in `packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanDuck.test.ts` verifies `AutoMovieMotionHumanDuck.bowJoints` returns a fresh proximal-to-distal spine-to-head joint chain.

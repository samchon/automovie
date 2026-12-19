# src/primitives/human/authoring/reach/AutoMovieMotionHumanIntercept.ts#AutoMovieMotionHumanIntercept.takeGloved

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a catch in a worn glove's pocket with `caught` and `secured` events; the Motion compiler solves the pocket placement and prop capture.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and merely tags the props with a literal `{ type: "pocket", target, side }` receiver as an `intercept` operation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanIntercept.takeGloved catches a prop in flight in the pocket of a glove worn on the stated hand. The public SDK test "takeGloved keeps a passed ball in the pocket of the glove worn on the hand" in `packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanIntercept.test.ts` checks this. The receiver wears a fielder's `AutoMovieArchetypeGlove` on the left hand, its wrist opening seated on the hand and its pocket on the palm side. A partner 2.5 m opposite chest-passes a ball with a 0.42 s flight. The test requires three things:

- the passer's `release` comes before `caught`, which comes before `secured`;
- at `secured`, the glove's `pocket` site lies within the ball's radius plus `AutoMovieCoreFilmTolerance.RIGID` of the ball's centre;
- the play keeps the bounds every motion keeps, and two plays give the same poses.

The test does not measure whether the pocket still holds the ball after `secured`. The test fails until the compiler gains an operation-length law and a service for `intercept` (#5396).

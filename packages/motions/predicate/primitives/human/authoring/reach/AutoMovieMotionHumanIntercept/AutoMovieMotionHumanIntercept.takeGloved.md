# src/primitives/human/authoring/reach/AutoMovieMotionHumanIntercept.ts#AutoMovieMotionHumanIntercept.takeGloved

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a catch in a worn glove's pocket with `caught` and `secured` events; the Motion compiler solves the pocket placement and prop capture.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and merely tags the props with a literal `{ type: "pocket", target, side }` receiver as an `intercept` operation.

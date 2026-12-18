# src/primitives/human/authoring/reach/AutoMovieMotionHumanIntercept.ts#AutoMovieMotionHumanIntercept.give

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares an open-handed stop that gives with a flying prop without catching it; the Motion compiler solves the contact surfaces and rebound.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and, after separating `sides`, emits the literal `{ type: "surface", sides }` receiver in an `intercept` declaration.

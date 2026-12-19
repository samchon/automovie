# src/primitives/human/authoring/reach/AutoMovieMotionHumanIntercept.ts#AutoMovieMotionHumanIntercept.give

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares an open-handed stop that gives with a flying prop without catching it; the Motion compiler solves the contact surfaces and rebound.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and, after separating `sides`, emits the literal `{ type: "surface", sides }` receiver in an `intercept` declaration.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanIntercept.give stops a prop in flight with open hands and gives with it without keeping it. The public SDK test "give stops a passed ball with open hands and lets it go, keeping none of it" in `packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanIntercept.test.ts` checks part of this. A partner 2.5 m opposite chest-passes a ball with a 0.42 s flight, and the receiver meets it with both hands. The test requires three things:

- the passer's `release` comes before `caught`, which comes before `secured`;
- neither of the receiver's hands grips the ball at the film's end;
- the play keeps the bounds every motion keeps, and two plays give the same poses.

Three parts of the promise stay unmeasured: that the ball stops, that the hands are open at the contact, and that the hands give with it.

The test fails until the compiler gains an operation-length law and a service for `intercept` (#5396).

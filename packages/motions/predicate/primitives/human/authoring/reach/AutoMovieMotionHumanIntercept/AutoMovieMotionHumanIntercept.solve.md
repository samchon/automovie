# src/primitives/human/authoring/reach/AutoMovieMotionHumanIntercept.ts#AutoMovieMotionHumanIntercept.solve

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a phase length ending at the catch's `caught` event; the Motion compiler measures the phase and places the catch.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper; it returns the literal `{ type: "operation", operation, end: "caught" }` length record.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanIntercept.solve declares a phase that ends as the catch's hands meet the prop. The public SDK test "solve ends the approach at the instant the hands meet the ball, for an early and a late meeting" in `packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanIntercept.test.ts` checks this. The approach phase of a two-palm catch of a chest pass is timed by `solve`, with the ball met 0.42 s and 0.52 s after the launch. In both, the next phase's opening `contact` and the catch's `caught` event come in either order, so they fall at the same instant. Each play keeps the bounds every motion keeps, and two plays give the same poses. The test fails until the compiler gains an operation-length law and a service for `intercept` (#5396).

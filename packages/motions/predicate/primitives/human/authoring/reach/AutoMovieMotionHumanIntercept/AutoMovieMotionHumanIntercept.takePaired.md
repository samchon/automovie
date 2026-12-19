# src/primitives/human/authoring/reach/AutoMovieMotionHumanIntercept.ts#AutoMovieMotionHumanIntercept.takePaired

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a catch between both palms with `caught` and `secured` events; the Motion compiler solves the paired hand contact and prop momentum.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It invokes no helper and returns the `intercept` operation with the literal `{ type: "palms" }` receiver.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanIntercept.takePaired: Motion primitive. It declares a catch between both palms with `caught` and `secured` events; the Motion compiler solves the paired hand contact and prop momentum. The public SDK test `packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanIntercept.test.ts` ("intercept takePaired keeps the prop and a paired palms receiver") exercises `AutoMovieMotionHumanIntercept.takePaired` directly and asserts that intercept takePaired keeps the prop and a paired palms receiver.

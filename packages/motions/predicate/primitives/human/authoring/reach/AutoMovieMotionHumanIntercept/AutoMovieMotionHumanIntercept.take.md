# src/primitives/human/authoring/reach/AutoMovieMotionHumanIntercept.ts#AutoMovieMotionHumanIntercept.take

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a one-handed catch of a prop in flight with `caught` and `secured` events; the Motion compiler solves the hand contact and momentum transfer.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper; it splits `side` from the props and writes the literal `{ type: "grip", side }` receiver inside an `intercept` declaration.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanIntercept.take: Motion primitive. It declares a one-handed catch of a prop in flight with `caught` and `secured` events; the Motion compiler solves the hand contact and momentum transfer. The public SDK test `packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanIntercept.test.ts` ("intercept take keeps the prop and a hand grip receiver") exercises `AutoMovieMotionHumanIntercept.take` directly and asserts that intercept take keeps the prop and a hand grip receiver.

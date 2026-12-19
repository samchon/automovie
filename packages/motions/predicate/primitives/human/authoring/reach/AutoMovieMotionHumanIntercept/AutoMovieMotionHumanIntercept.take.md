# src/primitives/human/authoring/reach/AutoMovieMotionHumanIntercept.ts#AutoMovieMotionHumanIntercept.take

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a one-handed catch of a prop in flight with `caught` and `secured` events; the Motion compiler solves the hand contact and momentum transfer.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper; it splits `side` from the props and writes the literal `{ type: "grip", side }` receiver inside an `intercept` declaration.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanIntercept.take` keeps its promise: Motion primitive. It declares a one-handed catch of a prop in flight with `caught` and `secured` events; the Motion compiler solves the hand contact and momentum transfer. The intercept promise supports the catches and releases checked by `src/executable/cases/feature/catchFeatures.ts` (`catch-one-hand`, `catch-two-palms`) and `releaseFeatures.ts` (`release-held-ball`); no dedicated intercept case exists yet.

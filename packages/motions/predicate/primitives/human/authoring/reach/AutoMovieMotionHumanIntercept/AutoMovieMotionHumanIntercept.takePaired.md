# src/primitives/human/authoring/reach/AutoMovieMotionHumanIntercept.ts#AutoMovieMotionHumanIntercept.takePaired

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a catch between both palms with `caught` and `secured` events; the Motion compiler solves the paired hand contact and prop momentum.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It invokes no helper and returns the `intercept` operation with the literal `{ type: "palms" }` receiver.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanIntercept.takePaired` keeps its promise: Motion primitive. It declares a catch between both palms with `caught` and `secured` events; the Motion compiler solves the paired hand contact and prop momentum. The intercept promise supports the catches and releases checked by `src/executable/cases/feature/catchFeatures.ts` (`catch-one-hand`, `catch-two-palms`) and `releaseFeatures.ts` (`release-held-ball`); no dedicated intercept case exists yet.

# src/primitives/human/perform/AutoMovieMotionHumanObject.ts#AutoMovieMotionHumanObject.prop

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A placement names a model and its frame. The compiler binds the declared points and tracks to that placement.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionHumanObject.prop` spreads the supplied `IPlacement` and defaults omitted `points` to `{}` without resolving asset sites, world transforms or joint tracks.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanCar.test.ts follows both footrests of a placed sedan. The case has not been run on the new SDK.

# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.draw

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns legged pull parameters carrying the authored pull settings, cited bearing data and neck/head links; the compiler solves leaning into the collar.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Copies the props and attaches the static EQUINE_BEARING record and literal neck/head link list, without computing body lean.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionEquineRide.draw: Returns legged pull parameters carrying the authored pull settings, cited bearing data and neck/head links; the compiler solves leaning into the collar. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.test.ts` ("equine ride draw compiles a legged movement leaning into its load") exercises `AutoMovieMotionEquineRide.draw` directly and asserts that equine ride draw compiles a legged movement leaning into its load.

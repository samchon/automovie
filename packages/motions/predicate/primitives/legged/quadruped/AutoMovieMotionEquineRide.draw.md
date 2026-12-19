# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.draw

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns legged pull parameters carrying the authored pull settings, cited bearing data and neck/head links; the compiler solves leaning into the collar.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Copies the props and attaches the static EQUINE_BEARING record and literal neck/head link list, without computing body lean.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionEquineRide.draw` keeps its promise: Returns legged pull parameters carrying the authored pull settings, cited bearing data and neck/head links; the compiler solves leaning into the collar. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.

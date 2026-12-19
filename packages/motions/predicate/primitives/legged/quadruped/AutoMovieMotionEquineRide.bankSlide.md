# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.bankSlide

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a legged slide summary describing a steep bank descent on both hind hooves; the compiler solves the slide.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Packs the authored window with literal hind effectors, advance share 0.25, fold 40, pitch 20 and lift 1, without computing ground contact.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionEquineRide.bankSlide` keeps its promise: Returns a legged slide summary describing a steep bank descent on both hind hooves; the compiler solves the slide. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.

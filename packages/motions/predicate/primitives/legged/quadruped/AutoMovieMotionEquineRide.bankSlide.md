# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.bankSlide

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a legged slide summary describing a steep bank descent on both hind hooves; the compiler solves the slide.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Packs the authored window with literal hind effectors, advance share 0.25, fold 40, pitch 20 and lift 1, without computing ground contact.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionEquineRide.bankSlide: Returns a legged slide summary describing a steep bank descent on both hind hooves; the compiler solves the slide. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.test.ts` ("equine ride bankSlide compiles the folded hind slide") exercises `AutoMovieMotionEquineRide.bankSlide` directly and asserts that equine ride bankSlide compiles the folded hind slide.

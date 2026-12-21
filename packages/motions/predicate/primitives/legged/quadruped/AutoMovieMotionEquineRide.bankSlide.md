# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.bankSlide

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Request a hind slide with explicit advance, fold, pitch and lift.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquineRide.bankSlide` returns `{ type: 'slide', ...props, effectors: ['leftHind', 'rightHind'] }` directly; slope contact, hock flexion and forelimb steering lift are computed by the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test `equine ride bankSlide compiles the folded hind slide` in `AutoMovieMotionEquineRide.test.ts` attaches `bankSlide` (`advance: { share: 0.25 }, fold: 40, pitch: 20, lift: 1`) to a walking horse and verifies positive compiled duration.

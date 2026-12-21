# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.slideStop

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Slide both hind hooves by the authored advance.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquineRide.slideStop` returns `{ type: 'slide', ...props, effectors: ['leftHind', 'rightHind'] }` directly without computing braking deceleration or hind-hoof slide length locally.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test `equine ride slideStop compiles the hind hoof slide` in `AutoMovieMotionEquineRide.test.ts` attaches `slideStop({ start: 1, end: 3, entry: 0.2, advance: 0.4 })` to a walking horse and verifies positive compiled duration.

# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.rear

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns the keyed legged-pose declaration for rearing from a square stand with a gathered entry; the compiler fits the hooves and body.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Calls declareEquineAct with literal start and end share keys and a stand gather shifted down 0.06 m, without solving posture or support.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionEquine.rear: Returns the keyed legged-pose declaration for rearing from a square stand with a gathered entry; the compiler fits the hooves and body. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.test.ts` ("equine act %s compiles over its authored phases", row `rear`) exercises `AutoMovieMotionEquine.rear` directly and asserts that equine act rear compiles over its authored phases.

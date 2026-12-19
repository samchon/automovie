# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.lift

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a three-hoof stand declaration with one fore or hind limb folded through the hold; the compiler fits the folded limb.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Selects the cited EQUINE_FOLDS fore or hind tuple from the authored limb and delegates to declareEquineFold, without bend solving.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionEquine.lift: Returns a three-hoof stand declaration with one fore or hind limb folded through the hold; the compiler fits the folded limb. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.test.ts` ("equine act %s compiles over its authored phases", row `lift`) exercises `AutoMovieMotionEquine.lift` directly and asserts that equine act lift compiles over its authored phases.

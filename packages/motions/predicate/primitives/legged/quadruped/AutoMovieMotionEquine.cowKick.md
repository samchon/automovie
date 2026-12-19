# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.cowKick

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a three-hoof stand declaration folding one hind limb forward toward the belly; the compiler fits the cow-kick pose.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Calls declareEquineFold with the side's hind link and the cited EQUINE_FOLDS.cowKick tuple, without solving leg motion.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionEquine.cowKick: Returns a three-hoof stand declaration folding one hind limb forward toward the belly; the compiler fits the cow-kick pose. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.test.ts` ("equine act %s compiles over its authored phases", row `cowKick`) exercises `AutoMovieMotionEquine.cowKick` directly and asserts that equine act cowKick compiles over its authored phases.

# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.kick

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a keyed legged-pose declaration kicking both hind hooves from a bucked hindquarter rise; the compiler fits both hind legs.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Maps left and right hind limbs to literal world-frame reaches at the authored points with pitch -15, solving no kick trajectory.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionEquine.kick: Returns a keyed legged-pose declaration kicking both hind hooves from a bucked hindquarter rise; the compiler fits both hind legs. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.test.ts` ("equine act %s compiles over its authored phases", row `kick`) exercises `AutoMovieMotionEquine.kick` directly and asserts that equine act kick compiles over its authored phases.

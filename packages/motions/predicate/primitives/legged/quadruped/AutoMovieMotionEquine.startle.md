# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.startle

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns the keyed legged-pose declaration for dropping and drawing back in place over planted hooves; the compiler fits the startled stance.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Delegates to shift with literal drop 0.05 m and back 0.06 m values, adding no balance or timing calculation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionEquine.startle: Returns the keyed legged-pose declaration for dropping and drawing back in place over planted hooves; the compiler fits the startled stance. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.test.ts` ("equine act %s compiles over its authored phases", row `startle`) exercises `AutoMovieMotionEquine.startle` directly and asserts that equine act startle compiles over its authored phases.

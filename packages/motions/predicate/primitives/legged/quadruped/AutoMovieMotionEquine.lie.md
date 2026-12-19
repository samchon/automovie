# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.lie

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a keyed legged-pose declaration lying on the chest and rolling onto a given side; the compiler fits the resting body.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Chooses the literal chest or side posture keys and shares from the optional authored side and calls declareEquineAct, computing no roll path.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionEquine.lie: Returns a keyed legged-pose declaration lying on the chest and rolling onto a given side; the compiler fits the resting body. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.test.ts` ("equine act %s compiles over its authored phases", row `lie`) exercises `AutoMovieMotionEquine.lie` directly and asserts that equine act lie compiles over its authored phases.

# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.buck

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an alternating legged-pose program of bucks and stands with the authored count and pitch; the compiler solves the bucking motion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds the literal alternating request with pair buck/stand, count default one, finish first, downward pitch and stand gather shift, reading no body state.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionEquine.buck: Returns an alternating legged-pose program of bucks and stands with the authored count and pitch; the compiler solves the bucking motion. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.test.ts` ("equine act %s compiles over its authored phases", row `buck`) exercises `AutoMovieMotionEquine.buck` directly and asserts that equine act buck compiles over its authored phases.

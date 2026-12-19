# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.kneel

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a keyed legged-pose declaration kneeling on both carpi over planted hind hooves; the compiler fits the kneeling support.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Calls declareEquineAct with two literal kneel keys marked stop at shares zero and one, without solving the carpal contacts.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionEquine.kneel: Returns a keyed legged-pose declaration kneeling on both carpi over planted hind hooves; the compiler fits the kneeling support. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.test.ts` ("equine act %s compiles over its authored phases", row `kneel`) exercises `AutoMovieMotionEquine.kneel` directly and asserts that equine act kneel compiles over its authored phases.

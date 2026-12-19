# src/primitives/legged/quadruped/AutoMovieMotionEquineFace.ts#AutoMovieMotionEquineFace.respond

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns the threat-response declaration holding a threat for 1.2 s after an attack; the compiler fits the response posture and timing.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Supplies literal entry 0.2, hold 0.8 and exit 0.2 window values to threaten and forwards the authored threat fields, adding no reaction calculation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionEquineFace.respond: Returns the threat-response declaration holding a threat for 1.2 s after an attack; the compiler fits the response posture and timing. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.test.ts` ("equine face %s compiles its authored expression", row `respond`) exercises `AutoMovieMotionEquineFace.respond` directly and asserts that equine face respond compiles its authored expression.

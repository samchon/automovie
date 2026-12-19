# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.shift

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a keyed legged-pose declaration moving the horse over its planted hooves between two stands; the compiler fits the body shift.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Calls declareEquineAct with two literal stand share keys carrying the authored shift vector, without evaluating balance.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionEquine.shift: Returns a keyed legged-pose declaration moving the horse over its planted hooves between two stands; the compiler fits the body shift. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.test.ts` ("equine act %s compiles over its authored phases", row `shift`) exercises `AutoMovieMotionEquine.shift` directly and asserts that equine act shift compiles over its authored phases.

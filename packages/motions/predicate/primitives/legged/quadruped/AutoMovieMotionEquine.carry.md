# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.carry

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a keyed stand declaration with authored neck and head carriage turns for a doze, flehmen or yawn; the compiler fits the posture.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Looks up the authored neck and head pair in EQUINE_CARRIAGES and writes literal turn records before calling declareEquineAct, without computing head position.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionEquine.carry: Returns a keyed stand declaration with authored neck and head carriage turns for a doze, flehmen or yawn; the compiler fits the posture. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.test.ts` ("equine act %s compiles over its authored phases", row `carry`) exercises `AutoMovieMotionEquine.carry` directly and asserts that equine act carry compiles over its authored phases.

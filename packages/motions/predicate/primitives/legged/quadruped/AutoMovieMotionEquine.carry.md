# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.carry

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a keyed stand declaration with authored neck and head carriage turns for a doze, flehmen or yawn; the compiler fits the posture.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Looks up the authored neck and head pair in EQUINE_CARRIAGES and writes literal turn records before calling declareEquineAct, without computing head position.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionEquine.carry` keeps its promise: Returns a keyed stand declaration with authored neck and head carriage turns for a doze, flehmen or yawn; the compiler fits the posture. The equine legged-pose shared laws are exercised by the horse cases in `src/primitives/legged/quadruped/AutoMovieMotionEquineRide.test.ts` and the tempo cases in `AutoMovieMotionLegged.test.ts`; no dedicated SDK case yet drives this halted act through the public performance.

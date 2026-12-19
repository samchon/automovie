# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.lie

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a keyed legged-pose declaration lying on the chest and rolling onto a given side; the compiler fits the resting body.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Chooses the literal chest or side posture keys and shares from the optional authored side and calls declareEquineAct, computing no roll path.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionEquine.lie` keeps its promise: Returns a keyed legged-pose declaration lying on the chest and rolling onto a given side; the compiler fits the resting body. The equine legged-pose shared laws are exercised by the horse cases in `src/primitives/legged/quadruped/AutoMovieMotionEquineRide.test.ts` and the tempo cases in `AutoMovieMotionLegged.test.ts`; no dedicated SDK case yet drives this halted act through the public performance.

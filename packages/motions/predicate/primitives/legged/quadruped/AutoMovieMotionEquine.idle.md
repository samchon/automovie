# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.idle

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a recurring movement declaration whose emergent states follow the supplied feet and habitual acts; the compiler schedules the idle behaviour.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Maps EQUINE_STANDING_CHAIN states to chain records with authored feet and enumerates the supplied acts into an often-list using cited EQUINE_HABITS, without simulating transitions.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionEquine.idle` keeps its promise: Returns a recurring movement declaration whose emergent states follow the supplied feet and habitual acts; the compiler schedules the idle behaviour. The equine legged-pose shared laws are exercised by the horse cases in `src/primitives/legged/quadruped/AutoMovieMotionEquineRide.test.ts` and the tempo cases in `AutoMovieMotionLegged.test.ts`; no dedicated SDK case yet drives this halted act through the public performance.

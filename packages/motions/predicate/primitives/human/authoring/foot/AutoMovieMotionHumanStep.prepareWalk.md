# src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.prepareWalk

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns a walk to a floor point on a clock as long as the route by declaring the travel operation and its travel phase length for the Motion compiler to time and place.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls declareWalk, which converts floor points with floorPoint, passes the route and gait fields to AutoMovieMotionHumanBase.travel and wraps the result with declareTimedTravel using only authored data and literal declarations; no path, speed or footfall is computed here.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"climb, climbing, prepareWalk, approach, follow, lunge, capture, shuffle, locomote, slip and board declare valid operations"` in `packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.test.ts` calls `AutoMovieMotionHumanStep.prepareWalk`, checks its emitted declaration, and admits it through `AutoMovieCompiler.motion.program`.

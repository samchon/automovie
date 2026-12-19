# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.stepAside

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a one-step lateral steps program ordering near fore, near hind, far fore and far hind; the compiler executes the side steps.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds the literal step sequence from the authored side and width with limb names, comparing no hoof positions.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionEquine.stepAside` keeps its promise: Returns a one-step lateral steps program ordering near fore, near hind, far fore and far hind; the compiler executes the side steps. The equine legged-pose shared laws are exercised by the horse cases in `src/primitives/legged/quadruped/AutoMovieMotionEquineRide.test.ts` and the tempo cases in `AutoMovieMotionLegged.test.ts`; no dedicated SDK case yet drives this halted act through the public performance.

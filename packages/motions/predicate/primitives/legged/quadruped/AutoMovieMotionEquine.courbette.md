# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.courbette

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an alternating legged-pose program leaping on the hind legs with forelegs folded and a forward advance; the compiler solves the leaps.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds the literal alternating program from authored leap count, rear 32.5 pitch, EQUINE_FOLDS turn data, stand gather and advance length and landing lists without trajectory solving.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionEquine.courbette` keeps its promise: Returns an alternating legged-pose program leaping on the hind legs with forelegs folded and a forward advance; the compiler solves the leaps. The equine legged-pose shared laws are exercised by the horse cases in `src/primitives/legged/quadruped/AutoMovieMotionEquineRide.test.ts` and the tempo cases in `AutoMovieMotionLegged.test.ts`; no dedicated SDK case yet drives this halted act through the public performance.

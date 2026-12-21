# src/primitives/entity/fixture/AutoMovieMotionCondition.ts#AutoMovieMotionCondition.clear

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a finished-film clearance condition requiring passing bodies to stay apart by their margins; the compiler checks separation.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Constructs the literal clear condition token from the authored props, without measuring body distance.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK test `"clear holds for two bodies kept a metre apart over the interval and breaches, naming the pair and its margin, when they stand a quarter metre apart"` in `packages/motions/src/primitives/entity/fixture/AutoMovieMotionCondition.test.ts` exercises `AutoMovieMotionCondition.clear` through `AutoMovieCompiler.motion.judge`, asserting clearance holds at 1 m separation and reports a breach at 0.25 m. The test currently fails in `motion.judge` (`kind: "reference"`, `"A condition input is unavailable or ambiguous."`).

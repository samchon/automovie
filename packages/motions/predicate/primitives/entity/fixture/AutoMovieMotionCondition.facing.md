# src/primitives/entity/fixture/AutoMovieMotionCondition.ts#AutoMovieMotionCondition.facing

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a finished-film facing condition tie between an actor and target over an interval; the compiler judges whether the body faces it.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Spreads the authored props into a literal facing condition record and reads no body or target pose.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing public SDK test `"facing holds while a body's heading keeps the aim on its target and breaches by the degrees off it when the target lies to its side"` in `packages/motions/src/primitives/entity/fixture/AutoMovieMotionCondition.test.ts` exercises `AutoMovieMotionCondition.facing` through `AutoMovieCompiler.motion.judge`, verifying the condition holds when aimed at the target and breaches by the angular offset when off-axis.

# src/primitives/entity/fixture/AutoMovieMotionCondition.ts#AutoMovieMotionCondition.withConveyor

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The compiler judges the walker relative to the moving support.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The condition names the conveyor model and its band link.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK test `"withConveyor holds for a walker carried the way the band runs and breaches, by the metres gone back along the band, for one walking slower than it"` in `packages/motions/src/primitives/entity/fixture/AutoMovieMotionCondition.test.ts` exercises `AutoMovieMotionCondition.withConveyor` through `AutoMovieCompiler.motion.judge`. The test currently fails when preparing the conveyor body (`move.movement` `kind: "service"`, `"No supported clock for the requested course, gait or joint schedule."`).

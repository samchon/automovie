# src/primitives/entity/machine/AutoMovieMotionMachine.ts#AutoMovieMotionMachine.stroke

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement placing the machine and declaring one jerk-limited track on the motor link; the compiler drives the stroke.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Packs the authored stroke profile into a literal track and optionally adds depart/arrive names, without evaluating joint motion.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionMachine.stroke` keeps its promise: Returns an entity movement placing the machine and declaring one jerk-limited track on the motor link; the compiler drives the stroke. The SDK test coverage in `packages/motions/src/primitives/entity/machine/AutoMovieMotionMachine.test.ts` (a stroke drives the motor joint between its stops and announces them) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.

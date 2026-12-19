# src/primitives/entity/machine/AutoMovieMotionMachine.ts#AutoMovieMotionMachine.stroke

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement placing the machine and declaring one jerk-limited track on the motor link; the compiler drives the stroke.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Packs the authored stroke profile into a literal track and optionally adds depart/arrive names, without evaluating joint motion.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionMachine.stroke: Returns an entity movement placing the machine and declaring one jerk-limited track on the motor link; the compiler drives the stroke. The public SDK test `packages/motions/src/primitives/entity/machine/AutoMovieMotionMachine.test.ts` ("a stroke drives the motor joint between its stops and announces them") exercises `AutoMovieMotionMachine.stroke` directly and asserts that a stroke drives the motor joint between its stops and announces them.

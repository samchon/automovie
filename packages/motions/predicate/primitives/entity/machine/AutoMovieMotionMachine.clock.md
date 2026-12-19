# src/primitives/entity/machine/AutoMovieMotionMachine.ts#AutoMovieMotionMachine.clock

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement placing the machine and declaring each clock tick as a minimum-jerk motor track; the compiler steps the hands.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Maps the authored tick list to literal track records naming tickN finishes, without computing gear angles.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionMachine.clock` keeps its promise: Returns an entity movement placing the machine and declaring each clock tick as a minimum-jerk motor track; the compiler steps the hands. The SDK test coverage in `packages/motions/src/primitives/entity/machine/AutoMovieMotionMachine.test.ts` (a clock steps its motor through each tick) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.

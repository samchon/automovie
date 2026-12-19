# src/primitives/entity/machine/AutoMovieMotionMachine.ts#AutoMovieMotionMachine.clock

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement placing the machine and declaring each clock tick as a minimum-jerk motor track; the compiler steps the hands.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Maps the authored tick list to literal track records naming tickN finishes, without computing gear angles.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionMachine.clock: Returns an entity movement placing the machine and declaring each clock tick as a minimum-jerk motor track; the compiler steps the hands. The public SDK test `packages/motions/src/primitives/entity/machine/AutoMovieMotionMachine.test.ts` ("a clock steps its motor through each tick") exercises `AutoMovieMotionMachine.clock` directly and asserts that a clock steps its motor through each tick.

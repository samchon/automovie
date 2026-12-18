# src/primitives/entity/machine/AutoMovieMotionMachine.ts#AutoMovieMotionMachine.clock

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement placing the machine and declaring each clock tick as a minimum-jerk motor track; the compiler steps the hands.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Maps the authored tick list to literal track records naming tickN finishes, without computing gear angles.

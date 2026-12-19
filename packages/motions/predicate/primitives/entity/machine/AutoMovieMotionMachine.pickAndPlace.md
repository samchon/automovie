# src/primitives/entity/machine/AutoMovieMotionMachine.ts#AutoMovieMotionMachine.pickAndPlace

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement placing the machine, declaring phase-wise joint tracks and a held load with grip and release cues; the compiler solves the handling motion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Flattens approach, carry and retreat phases into literal tracks whose starts come from the preceding authored phase end or start, and records load ownership without contact solving.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionMachine.pickAndPlace` keeps its promise: Returns an entity movement placing the machine, declaring phase-wise joint tracks and a held load with grip and release cues; the compiler solves the handling motion. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.

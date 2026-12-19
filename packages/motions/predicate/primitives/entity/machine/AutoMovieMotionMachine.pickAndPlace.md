# src/primitives/entity/machine/AutoMovieMotionMachine.ts#AutoMovieMotionMachine.pickAndPlace

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement placing the machine, declaring phase-wise joint tracks and a held load with grip and release cues; the compiler solves the handling motion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Flattens approach, carry and retreat phases into literal tracks whose starts come from the preceding authored phase end or start, and records load ownership without contact solving.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionMachine.pickAndPlace: Returns an entity movement placing the machine, declaring phase-wise joint tracks and a held load with grip and release cues; the compiler solves the handling motion. The public SDK test `packages/motions/src/primitives/entity/machine/AutoMovieMotionMachine.test.ts` ("pickAndPlace takes the load at grip, carries it and releases it") exercises `AutoMovieMotionMachine.pickAndPlace` directly and asserts that pickAndPlace takes the load at grip, carries it and releases it.

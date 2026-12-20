# src/primitives/entity/fixture/AutoMovieMotionCondition.ts#AutoMovieMotionCondition.docked

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The compiler judges whether the car and applicable doors hold their specified values.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The condition uses the same indexed stops as the movement. Selection of the coordinate and active doors belongs to the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK test `packages/motions/src/primitives/entity/fixture/AutoMovieMotionCondition.test.ts` exercises `AutoMovieMotionCondition.docked` in "docked asks a car resting at the ground to stand at the first landing above with its own door and that landing's door open, and leaves the other landing's door out".

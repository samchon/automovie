# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.lieStill

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Calls floorLieDown with the authored entry kind and a fixed three-second hold, composing the same lie-down route and settled hold to return the prepared hold.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

lieStill only supplies the literal hold value three and the authored kind to floorLieDown, which constructs phase, route and lieDown declarations and compiles through prepareFloorBase; hold timing and pose are resolved by the compiler.

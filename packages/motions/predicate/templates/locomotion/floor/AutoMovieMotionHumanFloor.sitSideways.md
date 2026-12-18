# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.sitSideways

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Calls floorLieDown with the side-sitting position and a fixed three-second hold, composing the seated route and settled phase to return the prepared result.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

sitSideways supplies the literal sitSide position and hold three to floorLieDown, which creates phase, route and lieDown declarations and compiles through prepareFloorBase; the compiler resolves the side sit.

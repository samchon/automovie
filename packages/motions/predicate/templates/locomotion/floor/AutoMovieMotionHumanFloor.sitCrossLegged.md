# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.sitCrossLegged

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Calls floorLieDown with the cross-legged position and a fixed three-second hold, composing a seated floor route and settled hold to return the prepared result.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

sitCrossLegged passes only the literal sitCrossed position and hold three to floorLieDown, which builds the route and lieDown declarations and compiles through prepareFloorBase; the compiler solves the folded-leg seat.

# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.sitCrossLegged

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Calls floorLieDown with the cross-legged position and a fixed three-second hold, composing a seated floor route and settled hold to return the prepared result.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

sitCrossLegged passes only the literal sitCrossed position and hold three to floorLieDown, which builds the route and lieDown declarations and compiles through prepareFloorBase; the compiler solves the folded-leg seat.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFloor.sitCrossLegged declares: Calls floorLieDown with the cross-legged position and a fixed three-second hold, composing a seated floor route and settled hold to return the prepared result. The public SDK feature cases in packages/motions/src/executable/cases/feature/floorFeatures.ts ("getUp", "lieDown", "floor-lie-still") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.

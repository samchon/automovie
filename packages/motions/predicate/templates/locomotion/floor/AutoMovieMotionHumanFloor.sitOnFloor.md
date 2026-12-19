# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.sitOnFloor

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Calls floorLieDown with the long-sit position and a fixed three-second hold, composing a seated floor route and hold to return the prepared result.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

sitOnFloor supplies the literal sitLong position and hold three to floorLieDown, which creates the route, phase and lieDown declarations and compiles through prepareFloorBase; the compiler solves the descent to the long sit.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFloor.sitOnFloor declares: Calls floorLieDown with the long-sit position and a fixed three-second hold, composing a seated floor route and hold to return the prepared result. The public SDK feature cases in packages/motions/src/executable/cases/feature/floorFeatures.ts ("getUp", "lieDown", "floor-lie-still"); packages/motions/src/executable/cases/feature/floorStretchFeatures.ts ("sit", "floor-stretch-seated-fold", "fold") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.

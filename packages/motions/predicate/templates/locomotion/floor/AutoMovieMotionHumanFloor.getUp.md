# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.getUp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Rises from the floor through floorGetUp, which chooses the authored rise route, declares rising and arrival phases around AutoMovieMotionHumanBase.getUp and returns the prepared rise.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

floorGetUp only selects route data from RISE_ROUTES by entry and pattern, maps stage events to phase lengths and a getUp route, adds cuts through cutsFrom and compiles with prepareFloorBase; the compiler computes the stance-by-stance rise.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFloor.getUp declares: Rises from the floor through floorGetUp, which chooses the authored rise route, declares rising and arrival phases around AutoMovieMotionHumanBase.getUp and returns the prepared rise. The public SDK feature cases in packages/motions/src/executable/cases/feature/floorFeatures.ts ("getUp", "lieDown", "floor-lie-still") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.

# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.roll

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Rolls over the back from standing back to standing through floorRoll with the authored direction, returning the prepared roll.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

roll forwards the context and authored direction value to floorRoll, which only builds the crouch, tuck, roll and rise declarations and compiles through prepareFloorBase; the compiler solves the roll and standing recovery.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFloor.roll declares: Rolls over the back from standing back to standing through floorRoll with the authored direction, returning the prepared roll. The public SDK feature cases in packages/motions/src/executable/cases/feature/floorFeatures.ts ("getUp", "lieDown", "floor-lie-still") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.

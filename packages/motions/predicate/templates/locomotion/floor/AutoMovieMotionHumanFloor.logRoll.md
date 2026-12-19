# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.logRoll

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Rolls a lying body sideways through floorLogRoll, which declares a long-axis AutoMovieMotionHumanBase.tumble from the authored half turns or point with rolling, rolled and settled phases before returning the prepared result.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

floorLogRoll maps the authored side, half-turn count or destination, end position and manner into literal tumble and phase declarations, using the HALF range share for counted rolls, and compiles through prepareFloorBase; the compiler computes the roll.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFloor.logRoll declares: Rolls a lying body sideways through floorLogRoll, which declares a long-axis AutoMovieMotionHumanBase.tumble from the authored half turns or point with rolling, rolled and settled phases before returning the prepared result. The public SDK feature cases in packages/motions/src/executable/cases/feature/floorFeatures.ts ("getUp", "lieDown", "floor-lie-still") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.

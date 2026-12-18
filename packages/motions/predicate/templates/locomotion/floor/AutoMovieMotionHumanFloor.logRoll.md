# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.logRoll

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Rolls a lying body sideways through floorLogRoll, which declares a long-axis AutoMovieMotionHumanBase.tumble from the authored half turns or point with rolling, rolled and settled phases before returning the prepared result.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

floorLogRoll maps the authored side, half-turn count or destination, end position and manner into literal tumble and phase declarations, using the HALF range share for counted rolls, and compiles through prepareFloorBase; the compiler computes the roll.

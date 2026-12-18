# src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.aidWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs an aided station-to-station walk through performAidWalk, which builds the support contact sequence and hand grips on the authored clock and returns the prepared result.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

performAidWalk only maps authored stations through declareAidStation into phase and contact declarations, uses floorPoint for the world origin, attaches Grip.on groups and compiles with prepareBuiltinMotion; its share arithmetic and AID_STEP_SHARES values are authored data, not solver work.

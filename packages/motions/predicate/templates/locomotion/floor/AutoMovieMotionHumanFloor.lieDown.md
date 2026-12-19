# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.lieDown

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Lowers to the floor through floorLieDown, which declares a route from lieDownRoutes with stage-length phases and an AutoMovieMotionHumanBase.lieDown operation ending seated or lying, returning the prepared descent.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

floorLieDown only selects the authored route, strips or builds literal phase ranges and a settled hold, adds locate cuts and compiles through prepareFloorBase; the compiler resolves each floor support and posture transition.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFloor.lieDown declares: Lowers to the floor through floorLieDown, which declares a route from lieDownRoutes with stage-length phases and an AutoMovieMotionHumanBase.lieDown operation ending seated or lying, returning the prepared descent. The public SDK feature cases in packages/motions/src/executable/cases/feature/floorFeatures.ts ("getUp", "lieDown", "floor-lie-still"); packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.test.ts ("records both feet and the seat", "sport balance recovery plan", "Start the capture response at the scheduled disturbance cue") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.

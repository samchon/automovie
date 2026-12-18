# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.lieDown

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Lowers to the floor through floorLieDown, which declares a route from lieDownRoutes with stage-length phases and an AutoMovieMotionHumanBase.lieDown operation ending seated or lying, returning the prepared descent.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

floorLieDown only selects the authored route, strips or builds literal phase ranges and a settled hold, adds locate cuts and compiles through prepareFloorBase; the compiler resolves each floor support and posture transition.

# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.capriole

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a keyed legged-pose declaration gathering, kicking out at the top and landing where it took off; the compiler fits the leap.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Calls declareEquineAct with literal stand and airborne share keys whose leg turns come from EQUINE_FOLDS lookups, computing no flight path.

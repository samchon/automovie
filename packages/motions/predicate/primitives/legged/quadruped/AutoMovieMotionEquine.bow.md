# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.bow

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a keyed legged-pose declaration with one foreleg stretched forward and the other knelt; the compiler fits the bow.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Calls declareEquineAct with literal kneel keys carrying a rest-frame reach to the authored stretch point, without solving the leg.

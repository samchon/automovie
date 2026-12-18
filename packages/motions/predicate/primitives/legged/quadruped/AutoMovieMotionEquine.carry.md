# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.carry

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a keyed stand declaration with authored neck and head carriage turns for a doze, flehmen or yawn; the compiler fits the posture.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Looks up the authored neck and head pair in EQUINE_CARRIAGES and writes literal turn records before calling declareEquineAct, without computing head position.

# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.swim

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a legged swim summary with diagonal limb strokes and authored neck turn over the supplied window; the compiler animates the swimming legs.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Maps cited EQUINE_STROKES and EQUINE_LIMB_LINKS into literal per-limb stroke records at phases zero and one half and mirrors the neck turn, without evaluating limb angles.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionEquineRide.swim` keeps its promise: Returns a legged swim summary with diagonal limb strokes and authored neck turn over the supplied window; the compiler animates the swimming legs. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.

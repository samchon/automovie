# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.swim

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a legged swim summary with diagonal limb strokes and authored neck turn over the supplied window; the compiler animates the swimming legs.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Maps cited EQUINE_STROKES and EQUINE_LIMB_LINKS into literal per-limb stroke records at phases zero and one half and mirrors the neck turn, without evaluating limb angles.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionEquineRide.swim: Returns a legged swim summary with diagonal limb strokes and authored neck turn over the supplied window; the compiler animates the swimming legs. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.test.ts` ("equine ride swim compiles the diagonal stroke figure") exercises `AutoMovieMotionEquineRide.swim` directly and asserts that equine ride swim compiles the diagonal stroke figure.

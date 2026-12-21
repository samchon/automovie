# src/primitives/entity/prop/AutoMovieMotionGarmentClosures.ts#AutoMovieMotionGarmentClosures.prepare

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Bind ordered closure strokes to the garment sites and mechanism. The compiler resolves material sites, attachments and cloth history on demand.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The declaration preserves the supplied inputs and tags the movement as clothClosure.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The tests `"cloth declarations keep a shared cut and the authored crossing and closure times"` and `"garment follow, closure and dressing execute through the public compiler and refuse missing participants"` in `packages/motions/src/primitives/entity/prop/AutoMovieMotionCloth.test.ts` import `AutoMovieMotionGarmentClosures` from `@automovie/motions`, verify `clothClosure` preserves the shared coat layer `topology` and stroke alignment, and bind a closure movement through `AutoMovieCompiler.motion.program` against a prepared performance to confirm missing staged garments are refused with compiler findings.


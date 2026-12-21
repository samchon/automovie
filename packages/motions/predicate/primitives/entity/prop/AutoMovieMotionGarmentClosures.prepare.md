# src/primitives/entity/prop/AutoMovieMotionGarmentClosures.ts#AutoMovieMotionGarmentClosures.prepare

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Bind ordered closure strokes to the garment sites and mechanism. The compiler resolves material sites, attachments and cloth history on demand.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The declaration preserves the supplied inputs and tags the movement as clothClosure.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test `"cloth declarations keep a shared cut and the authored crossing and closure times"` in `packages/motions/src/primitives/entity/prop/AutoMovieMotionCloth.test.ts` checks that `AutoMovieMotionGarmentClosures.prepare` emits `type: "clothClosure"`, preserves the shared coat layer `topology`, and aligns zipper `strokes[0]` with the dressing passages.


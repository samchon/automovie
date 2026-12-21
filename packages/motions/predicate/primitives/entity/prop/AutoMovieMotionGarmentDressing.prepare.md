# src/primitives/entity/prop/AutoMovieMotionGarmentDressing.ts#AutoMovieMotionGarmentDressing.prepare

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Bind the garment supports and limb passages on the film clock. The compiler resolves material sites, attachments and cloth history on demand.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The declaration preserves the supplied inputs and tags the movement as clothDressing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test `"cloth declarations keep a shared cut and the authored crossing and closure times"` in `packages/motions/src/primitives/entity/prop/AutoMovieMotionCloth.test.ts` checks that `AutoMovieMotionGarmentDressing.prepare` emits `type: "clothDressing"`, shares the coat layer `topology` with closure, and retains the enter and remove `passages` around the zipper stroke.


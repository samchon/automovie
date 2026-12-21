# src/primitives/entity/prop/AutoMovieMotionGarmentPose.ts#AutoMovieMotionGarmentPose.follow

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Attach a cloth patch or fitted layer to its wearer. The compiler resolves material sites, attachments and cloth history on demand.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The declaration preserves the supplied inputs and tags the movement as clothFollow.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test `"cloth declarations keep a shared cut and the authored crossing and closure times"` in `packages/motions/src/primitives/entity/prop/AutoMovieMotionCloth.test.ts` verifies that `AutoMovieMotionGarmentPose.follow` tags the movement `type: "clothFollow"` and retains the exact `PATCH` cloth reference for wearer `"actor"`.


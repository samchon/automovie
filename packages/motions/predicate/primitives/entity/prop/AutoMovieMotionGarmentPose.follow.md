# src/primitives/entity/prop/AutoMovieMotionGarmentPose.ts#AutoMovieMotionGarmentPose.follow

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Attach a cloth patch or fitted layer to its wearer. The compiler resolves material sites, attachments and cloth history on demand.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The declaration preserves the supplied inputs and tags the movement as clothFollow.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The tests `"cloth declarations keep a shared cut and the authored crossing and closure times"` and `"garment follow, closure and dressing execute through the public compiler and refuse missing participants"` in `packages/motions/src/primitives/entity/prop/AutoMovieMotionCloth.test.ts` import `AutoMovieMotionGarmentPose` from `@automovie/motions`, bind `follow` through `AutoMovieCompiler.motion.program` against a prepared wearer performance, verify the anchored cloth particle tracks the wearer's world x position (`0.4 m`), and confirm missing wearers are refused with compiler findings.


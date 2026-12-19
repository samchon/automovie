# src/primitives/human/perform/AutoMovieMotionHumanObject.ts#AutoMovieMotionHumanObject.prepareGrip

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Overloaded, it names a performer's grip site or bone attachment as a frame target, or returns the Motion compiler's resolved-bone reader for a prop attachment.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body overload calls `src/internal/motion-compiler/grip/prepareGripFrame.ts#prepareGripFrame`, which prepares the attachment reader through `src/internal/object-grips/bindHumanGripFrame.ts#bindHumanGripFrame`. The target overload calls no helper and returns a literal `site` (`gripLeft`/`gripRight`) or `link` record from the grip description and performer name; neither branch calculates a transform in the primitive.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanObject.prepareGrip` keeps its promise: Motion primitive. Overloaded, it names a performer's grip site or bone attachment as a frame target, or returns the Motion compiler's resolved-bone reader for a prop attachment. The namespace SDK cases in `packages/motions/src/executable/cases/feature/apparatusFeatures.ts` (apparatus-swing-*) and `packages/motions/src/executable/cases/feature/archeryFeatures.ts` (archery-loose) and `packages/motions/src/executable/cases/feature/armWrestleFeatures.ts` (social-arm-wrestle-*-wins) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.

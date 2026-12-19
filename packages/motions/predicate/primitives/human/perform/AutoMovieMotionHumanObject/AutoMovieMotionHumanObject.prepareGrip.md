# src/primitives/human/perform/AutoMovieMotionHumanObject.ts#AutoMovieMotionHumanObject.prepareGrip

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Overloaded, it names a performer's grip site or bone attachment as a frame target, or returns the Motion compiler's resolved-bone reader for a prop attachment.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body overload calls `src/internal/motion-compiler/grip/prepareGripFrame.ts#prepareGripFrame`, which prepares the attachment reader through `src/internal/object-grips/bindHumanGripFrame.ts#bindHumanGripFrame`. The target overload calls no helper and returns a literal `site` (`gripLeft`/`gripRight`) or `link` record from the grip description and performer name; neither branch calculates a transform in the primitive.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanObject.prepareGrip: Motion primitive. Overloaded, it names a performer's grip site or bone attachment as a frame target, or returns the Motion compiler's resolved-bone reader for a prop attachment. The public SDK test `packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanApparatus.test.ts` ("ropeTraverse transfers hand over hand and keeps the final grip through its hold") exercises `AutoMovieMotionHumanObject.prepareGrip` directly and asserts that ropeTraverse transfers hand over hand and keeps the final grip through its hold.

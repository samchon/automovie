# src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.type

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The typing operand keeps the text and one-based pause. Kinematics resolves fingers, site validation and timing.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanHand.type binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The typing operand keeps the text and one-based pause. Kinematics resolves fingers, site validation and timing. The public SDK test `packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.test.ts` ("hand type maps every character to its keyboard site and finger") exercises `AutoMovieMotionHumanHand.type` with keyboard `kb` and text `Ab`, asserting a `pressSites` operation with contacts on `kb.a` and `kb.b`, the first on the left hand with a digit.

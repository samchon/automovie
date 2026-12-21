# src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.type

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The typing operand keeps the text, keyboard, hands and optional one-based pause. Kinematics resolves fingers, site validation and timing.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanHand.type binds authored values to a `typing` declaration without reading keyboard layouts or computing keystroke times. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test suites `AutoMovieMotionHumanHand.test.ts` ("type presses each character's key in the text's order with its touch-typing hand, for any body and one-handed") and `AutoMovieMotionHumanEveryday.declarations.test.ts` exercise `AutoMovieMotionHumanHand.type` through the public SDK and check the declared `typing` operand and touch-typing contact order.

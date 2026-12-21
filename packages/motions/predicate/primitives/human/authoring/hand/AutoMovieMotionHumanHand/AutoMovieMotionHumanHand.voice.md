# src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.voice

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The voice operand carries the instrument, score, hands and timing instants. Kinematics resolves compatible keys, stopped and plucked strings and note timing.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanHand.voice binds authored values to a `voice` declaration without computing pitch mappings or fingerings. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test suites `AutoMovieMotionHumanHand.test.ts` ("voice plays each note's key at its onset counted from the passage's time, in order, for any body") and `AutoMovieMotionHumanEveryday.declarations.test.ts` exercise `AutoMovieMotionHumanHand.voice` through the public SDK and check the declared `voice` operand and note contact ordering.

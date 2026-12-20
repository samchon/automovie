# src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.voice

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The voice operand carries the score, tuning and strum boundaries. Kinematics resolves compatible stopped and plucked strings.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanHand.voice binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The voice operand carries the score, tuning and strum boundaries. Kinematics resolves compatible stopped and plucked strings. The public SDK test `packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.test.ts` ("hand voice maps each note to its instrument site and hold") exercises `AutoMovieMotionHumanHand.voice` with a piano keys instrument and one pitch-60 note of duration 0.5 s, asserting one `pressSites` contact on `piano.key0` holding for 0.5 s.

# src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.voice

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares an instrument score as `pressSites` contacts at the notes' seconds; the Motion compiler chooses hands, digits and fingerings and solves the key or string contacts.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls `src/internal/hand/declareHumanVoicedContacts.ts#declareHumanVoicedContacts`, which expands authored notes into key, string and fret contact records using only the note's pitch, time and instrument data. No hand angle, string choice or performance timing is computed here.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanHand.voice: Motion primitive. It declares an instrument score as `pressSites` contacts at the notes' seconds; the Motion compiler chooses hands, digits and fingerings and solves the key or string contacts. The public SDK test `packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.test.ts` ("hand voice maps each note to its instrument site and hold") exercises `AutoMovieMotionHumanHand.voice` with a piano keys instrument and one pitch-60 note of duration 0.5 s, asserting one `pressSites` contact on `piano.key0` holding for 0.5 s.

# Worked beats

<!-- @reference Production starter src/examples and its test in the CLI package. AutoMoviePerformanceBuilder, AutoMovieMotionHumanChain.modify and AutoMovieMotionHumanChain.duet. -->

`src/examples/` holds complete beats to start from. Copy the file nearest to yours into its scene under the [source layout](../development/source-layout.md#scenes-and-films) and replace the people, props and actions.

| File | Shows |
| --- | --- |
| `livingBeat.ts` | One person whose breath, blinks and unrest go on under a look at a phone, a start and a sigh |
| `dialogueShot.ts` | Two lines with mouth shapes, a gaze that takes turns, gestures cued by the words and one fixed shot |
| `mugBeat.ts` | A weary walk, a mug taken by its handle, a drink and a set-down with a smile added to it |
| `socialDuet.ts` | An arrival, an embrace, a whisper and a walk hand in hand |
| `findingReport.ts` | What a refused declaration must change, with the values the compiler accepts |
| `adult.ts` | The measured body the beats share |

Every beat states what happens and leaves the rest to the compiler.

- Name a prop's own site, such as a handle or a lip, instead of a hand position.
- Wait for a cue of another action or line instead of a computed second.
- Add a face, a gaze or a posture to an installed action with `AutoMovieMotionHumanChain.modify`.
- Write an act of two people as one `AutoMovieMotionHumanChain.duet`, so both start it together.
- Give breath, blinks and idle unrest to the performer as layers.

When the compiler refuses a beat, read `findingReport` and change the declaration. Choose a value inside the reported range for the scene. If the compiler refuses that value too, [report the failure](custom-actions.md#missing-capability).

Delete `src/examples/` before delivery if nothing in the production imports it.

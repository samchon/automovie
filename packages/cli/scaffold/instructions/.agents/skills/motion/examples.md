# Worked beats

<!-- @reference Production starter src/examples and its test in the CLI package. AutoMovieMotionHandling, AutoMovieMotionTouch, AutoMovieMotionSocial, AutoMovieMotionPassage and AutoMovieMotionPosture. -->

`src/examples/` holds complete beats, each a staging: the people and things, and the acts that say what happens between them. Copy the one nearest to yours, with the helpers it imports, into its scene under the [source layout](../development/source-layout.md#scenes-and-films) and replace the people, things and acts. A `@todo` marks a place that waits for the compiler and says what then replaces it. Delete the folder before delivery if nothing in the production imports it.

| File | Shows |
| --- | --- |
| `mugBeat.ts` | One person walks to a bench, drinks from a mug and puts it back |
| `livingBeat.ts` | One person waits, reads a phone, is surprised and sighs |
| `socialDuet.ts` | Two people hug, whisper and walk on hand in hand |
| `dialogueShot.ts` | Two people talk in a shot of a film |

State what happens and leave the rest to the compiler:

- Name the two places that meet, such as a palm and a handle or a mouth and a lip, instead of a position of the hand.
- Begin an act at a moment of another act or line, such as `picks/lifts`, instead of a computed second.
- Put a face, a look or a posture beside an act as an act of its own.
- Write what several people do together as one act that names a place on each of them.
- Lay breath and unrest over the acts with `AutoMovieMotionPosture.layOver`.
- State what bears each person at every moment. Let the next footholds begin where the last ones end.
- Take the words, sounds and times of a line from its accepted recording.
- Give each person their own measures. Keep a value of the beat only when the scene or a source supports it.

A compilation returns its motion beside its findings. When a finding says that a beat misses its target or limit, write it out with `findingReport.ts` and choose a value for the scene, inside the reported range if there is one. If that value misses too, [report the failure](custom-actions.md#missing-capability).

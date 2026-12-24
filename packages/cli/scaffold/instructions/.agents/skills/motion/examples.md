# Worked beats

<!-- @reference Production starter src/examples and its test in the CLI package. AutoMoviePerformanceBuilder, AutoMovieMotionHumanChain.modify, duet and ensemble. -->

`src/examples/` holds complete beats. Copy the one nearest to yours into its scene under the [source layout](../development/source-layout.md#scenes-and-films) and replace the people, props and actions. A `@todo` marks a place that waits for the compiler and says what then replaces it. Delete the folder before delivery if nothing in the production imports it.

State what happens and leave the rest to the compiler:

- Name a prop's own site, such as a handle or a lip, instead of a hand position.
- Wait for a cue of another action or line instead of a computed second.
- Add a face, a gaze or a posture to an installed action with `AutoMovieMotionHumanChain.modify`.
- Write an act of two people as one `AutoMovieMotionHumanChain.duet` and an act of more as one `ensemble`, so all start it together.
- Give breath, blinks and idle unrest to the performer as layers.
- Take the words, sounds and times of a line from its accepted recording.
- Give each person their own measures. Keep a value of the beat only when the scene or a source supports it.

When a finding says that a beat misses its target or limit, follow `findingReport.ts` and choose a value inside the reported range for the scene. If that value misses too, [report the failure](custom-actions.md#missing-capability).

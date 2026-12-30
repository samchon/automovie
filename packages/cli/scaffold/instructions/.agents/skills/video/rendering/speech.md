# Direct film speech

Stage each line as an act of its speaker with `AutoMovieMotionSignal.speak`. Use `src/examples/speaks.ts` as a starting point when available. Time each line by phoneme chunks or a named forced alignment of the [adopted audio](../../audio/acquisition.md#take-adoption), including live recordings and finished mixes.

Use the rig's `sounds` (`AutoMovieHumanSounds` for people) for each sound's effect on the body. Match the speaking part to the subject, including a beak, puppet's flap or robot's light.

- For a part that only opens or lights up, declare full opening as `aa` in the rig for lip-sync measurement. Drive it by loudness with `AutoMovieMotionSignal.measure`.
- Without a speaking part, omit synchronization and stage the line through posture and framing.

For [eligible dialogue lines](../../audio/acquisition.md#eligibility-for-dialogue-lines), bind each visible speaker to its staged body in `sound.speakers`. Check speech in cues and external mixes against the picture separately.

## Synchronization checks

Check `render-report.json`'s `findings` for measured lip-sync failures. Compare phoneme times and start frame with the displayed mouth. Address the reasons `IAutoMovieDialogueLipSync` reports for unmeasured lines.

Watch the speaking part open and close or light up. [Listen](../../audio/listening.md) for speaker identity and check synchronization, even on unmeasured lines.

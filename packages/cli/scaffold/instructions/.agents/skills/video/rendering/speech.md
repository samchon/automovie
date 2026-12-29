# Direct film speech

<!-- @reference `IAutoMovieRig.sounds`, `IAutoMovieDialogueSpeakerBinding` and `IAutoMovieDialogueLipSync` in `@automovie/interface`; `AutoMovieMotionSignal` in `@automovie/motions`; `AutoMovieFilmSound.measureDialogueLipSync` in `@automovie/film`. -->

Stage each line as an act of its speaker with `AutoMovieMotionSignal.speak` (see `src/examples/speaks.ts`). Time each line by phoneme chunks or a named forced alignment of the [adopted audio](../../audio/acquisition.md#take-adoption), including live recordings and finished mixes.

Use the rig's `sounds` (`AutoMovieHumanSounds` for people) for each sound's effect on the body. Any part can speak, including a beak, puppet's flap or robot's light.

- For a part that only opens or lights up, declare full opening as `aa` in the rig for lip-sync measurement. Drive it by loudness with `AutoMovieMotionSignal.measure`.
- Without a speaking part, omit synchronization and stage the line through posture and framing.

For lines in the film's sound list, bind each speaker to its staged body in `sound.speakers`.

## Synchronization checks

Check `render-report.json`'s `findings` for measured lip-sync failures. Compare phoneme times and start frame with the displayed mouth. Address the reasons `IAutoMovieDialogueLipSync` reports for unmeasured lines.

Watch the speaking part open and close or light up. [Listen](../../audio/listening.md) for speaker identity and check synchronization, even on unmeasured lines.

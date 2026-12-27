# Direct film speech

<!-- @reference `IAutoMovieRig.sounds`, `IAutoMovieDialogueSpeakerBinding` and `IAutoMovieDialogueLipSync` in `@automovie/interface`; `AutoMovieMotionSignal` in `@automovie/motions`; `AutoMovieRenderAudio.measureDialogueLipSync` in `@automovie/render`. -->

Stage each line as an act of its speaker with `AutoMovieMotionSignal.speak` (see `src/examples/speaks.ts`). Time each line by phoneme chunks or a named forced alignment of the [adopted audio](../../audio/acquisition.md#take-adoption), including live recordings and finished mixes.

Use the rig's `sounds` (`AutoMovieHumanSounds` for people) for each sound's effect on the body. Any part can speak, including a beak, puppet's flap or robot's light. If a part only opens or lights up, declare full opening as `aa` in the rig for lip-sync measurement and drive it by loudness with `AutoMovieMotionSignal.measure`. Without a speaking part, omit synchronization and stage the line through posture and framing.

Bind each speaker to its staged body in `sound.speakers`.

Check `render-report.json`'s `findings` for measured lip-sync failures. Compare phoneme times and start frame with the displayed mouth. Address the reasons `IAutoMovieDialogueLipSync` reports for unmeasured lines.

Watch and [listen](../../audio/listening.md) for visible closures and openings, speaker and synchronization, even on unmeasured lines.

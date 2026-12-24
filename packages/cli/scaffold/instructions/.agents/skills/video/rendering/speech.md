# Direct film speech

<!-- @reference `IAutoMovieRig.sounds`, `IAutoMovieDialogueSpeakerBinding` and `IAutoMovieDialogueLipSync` in `@automovie/interface`; `AutoMovieMotionSignal` in `@automovie/motions`; `AutoMovieRenderAudio.measureDialogueLipSync` in `@automovie/render`. -->

Stage each line as an act of its speaker with `AutoMovieMotionSignal.speak`, as `src/examples/speaks.ts` does. Time it by the phoneme chunks or a named forced alignment of the [adopted audio](../../audio/acquisition.md#take-adoption), also for a live recording or a finished mix.

Take what each sound does to the body from the `sounds` of its rig, which are `AutoMovieHumanSounds` for a person. A body may speak by any part, such as a beak, a puppet's flap or a robot's light. Where the rig states no sounds, let that part follow the loudness with `AutoMovieMotionSignal.measure`. Leave a body without such a part unsynchronized and stage the line by posture and framing.

Bind each speaker to its staged body in `sound.speakers`. Name in `sound` the sound at which the body is most open, unless it is the open vowel `aa`.

A measured lip-sync failure blocks publication. Compare phoneme times and start frame with the displayed mouth, and act on the reasons `IAutoMovieDialogueLipSync` reports for unmeasured lines.

Watch and [listen](../../audio/listening.md) for visible closures and openings, speaker and synchronization, even on unmeasured lines.

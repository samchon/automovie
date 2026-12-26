# Direct film speech

<!-- @reference `IAutoMovieRig.sounds`, `IAutoMovieDialogueSpeakerBinding` and `IAutoMovieDialogueLipSync` in `@automovie/interface`; `AutoMovieMotionSignal` in `@automovie/motions`; `AutoMovieRenderAudio.measureDialogueLipSync` in `@automovie/render`. -->

Stage each line as an act of its speaker with `AutoMovieMotionSignal.speak`, as `src/examples/speaks.ts` does. Time it by the phoneme chunks or a named forced alignment of the [adopted audio](../../audio/acquisition.md#take-adoption), also for a live recording or a finished mix.

Take what each sound does to the body from the `sounds` of its rig, which are `AutoMovieHumanSounds` for a person. A body may speak by any part, such as a beak, a puppet's flap or a robot's light. Where a part only opens or lights up, state its full opening in the rig as the sound `aa`, so that lip-sync is measured, and let it follow the loudness with `AutoMovieMotionSignal.measure`. Leave a body without such a part unsynchronized and stage the line by posture and framing.

Bind each speaker to its staged body in `sound.speakers`.

A measured lip-sync failure is recorded in `render-report.json`'s `findings`. Compare phoneme times and start frame with the displayed mouth, and act on the reasons `IAutoMovieDialogueLipSync` reports for unmeasured lines.

Watch and [listen](../../audio/listening.md) for visible closures and openings, speaker and synchronization, even on unmeasured lines.

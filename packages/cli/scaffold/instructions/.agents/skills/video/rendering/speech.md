# Direct film speech

<!-- @reference `IAutoMovieDialogueLipSync` in `@automovie/interface` and `AutoMovieRenderAudio.measureDialogueLipSync` in `@automovie/render` define the measured signal and its limits. -->

For synthesized `sound.lines` with receipts, `speak` receives mouth samples for capture and render. Apply them over each speaker's expression in `seek` and `seekShot` on the film clock, including transitions. For live recordings or a finished mix, which bypass that sampler, align mouths to the [adopted audio](../../audio/acquisition.md#take-adoption) in film time, with phoneme chunks or a named forced alignment.

Read the mouth channels the selected model declares, whatever its body. Apply `visemes` where it declares them. Otherwise open its mouth from loudness, through `aa` or `jaw`. For a body that speaks by another part, such as a beak, a puppet's flap or a robot's light, name that part's channel in `channels` of its `sound.speakers` entry and apply the sampled `channels`. Leave a model without a mouth channel unsynchronized and stage the line by posture and framing.

A measured lip-sync failure blocks publication. Compare phoneme times and start frame with the displayed mouth, and act on the reasons `IAutoMovieDialogueLipSync` reports for unmeasured lines.

Watch and [listen](../../audio/listening.md) for visible closures and openings, speaker and synchronization, even on unmeasured lines.

# Direct film speech

## Faces and speech

<!-- @reference `IAutoMovieDialogueLipSync` in `@automovie/interface` and `AutoMovieRenderAudio.measureDialogueLipSync` in `@automovie/render` define the measured signal and its limits. -->

Use the available face controls and [accepted speech](../../audio/acquisition.md). Record phoneme chunks when available or name the forced alignment used for the take.

For synthesized `sound.lines` with receipts, `speak` receives mouth samples for capture and render. Apply them over each speaker's expression in `seek` and `seekShot` on the film clock, including transitions.

For live recordings or a finished mix, align mouths to the adopted audio in film time. These sources bypass the automatic line sampler.

Read the mouth channels the selected model declares, whatever its body. Apply `visemes` where it declares them. Otherwise open its mouth from loudness, through `aa` or `jaw`. For a body that speaks by another part, such as a beak, a puppet's flap or a robot's light, name that part's channel in `channels` of its `sound.speakers` entry and apply the sampled `channels`. Set `activity` in that entry when the speaker opens its mouth later or less widely than in conversation. Leave a model without a mouth channel unsynchronized and stage the line by posture and framing.

Check speaker bindings. The lip-sync report measures recorded mouth signals. A measured failure blocks publication. Compare phoneme times and start frame with the displayed mouth for measured lag.

Read unmeasured reasons in `IAutoMovieDialogueLipSync`. Check the seek functions for `mouth-not-drawn` and `sound.speakers` for `speaker-not-bound`.

Inspect visible closures and openings. Watch and [listen](../../audio/listening.md#listening-and-acceptance) to verify speaker and synchronization even on unmeasured lines.

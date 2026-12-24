# Commissioned soundtrack

Plan tracks and [loudness](film-sound.md#loudness) against the [delivery profile](../production/project-context.md#the-delivery-profile). [Acquire](acquisition.md) recordings, [build effects](sound-effects.md) and [listen](listening.md#listening-and-acceptance) for acceptance.

A direct 3D film's dialogue belongs to its soundtrack. Follow [direct film speech](../video/rendering/speech.md#faces-and-speech) to time the mouths.

Use [music prompts](diffusion/prompts.md#music) for a generated score. Adopt it like any other take.

## Sound list

<!-- @reference `IAutoMovieFilmSound` and `IAutoMovieDeliveryContentAudit.IIntent` in `@automovie/interface`, and `IAutoMovieRenderFilmProduction.eventSound` and `playback` in `@automovie/render`. -->

Choose one route for a direct 3D film and verify the resulting streams against the profile.

- For a silent cut, omit `sound` and `eventSound`, and omit `delivery.audio` or set its `path` to null and `required` to false.
- For a separately finished mix, set `delivery.audio.path`. The render refuses `sound` or `eventSound` alongside it. Check played lines and cues against the screenplay.
- For an internal mix, supply `sound`, `eventSound` or both.

For `sound`, supply `IAutoMovieFilmSound`. Bind each synthesized `lines` entry to its speaker and [adopted file and receipt](acquisition.md#take-adoption). Place live recordings as supported audio cues. Set `scoreDucking` to lower music under spoken lines.

Use seeded `roomTone` when the scene needs a bed and lacks an ambience recording. Beds meeting on one frame crossfade.

A line plays at its own length from its start frame, so leave room before the next line and the film's end. Lengthen its `fadeInSeconds` or `fadeOutSeconds` where the recording's edge is heard.

Give a line or cue a `place` when the audience should hear where it comes from. Its keys lie in the frame of the shot's camera, so set a key with `cut: true` where the camera changes. Set `referenceMeters` when distance should lower it.

Omit `layout` for a stereo film. A layout mixes one channel for each loudspeaker, but the encoded film still carries two channels.

Set `eventSound: true` only on a film whose `playback` supplies its production. The render synthesizes events and footfalls on film frames from each shot’s camera perspective. It mixes them with `sound` when present. Listen for contact timing in the passage.

Declare what the events sound as.

<!-- @reference `IAutoMovieEventSound`, `IAutoMovieEventSoundRecording`, `IAutoMovieEventSoundGraph` and `AutoMovieAcousticMaterial` in `@automovie/interface`. -->

- Set `acoustic` on models and supports so that contacts sound from their materials. Use a named class, the constants of a substance or the modes of the body.
- Set an event's `sound.strike` when the impulse and time of its contact are known.
- Set an event's `sound.source` to an adopted recording, or to a graph of oscillators, noise and filters, when its kind and materials do not give the sound.
- Set an event's `sound.referenceMeters` by how far the source carries.
- Place an action sound without an event as an adopted cue at the played moment.

<!-- @reference `IAutoMovieSoundRoom`, `IAutoMovieFilmSound` and `IAutoMovieEventSound.room` in `@automovie/interface`, `AutoMovieFilmSoundRoom.faces` and `AutoMovieFilmSound.applyInteriorAcousticResponse` in `@automovie/film`, and `AutoMovieArchetypeSoundAbsorption` in `@automovie/archetypes`. -->

Declare in `sound.rooms` each place whose reverberation should be heard.

- State its size and reverberation time, and `bands` when its frequencies die away at different rates.
- For a room of a building, set `faces` when its walls should be heard as the first echoes of events. Make them with `AutoMovieFilmSoundRoom.faces` from the compiler's `environment.roomFaces`. For each material, return the row of `AutoMovieArchetypeSoundAbsorption.SURFACES` that is built like the surface, or null where none was measured.
- Raise `reflections` above 1 only when later echoes should be heard apart, because each step multiplies the work by the number of faces.
- Limit it by `shots` or frames when the film plays in several places. Events and footfalls take the first room that holds their shot and frame. Leave `shots` empty for a room that only lines and cues name.
- Set an event's `sound.room` to null when its recording already carries a room, or to the id of another room.
- Set `room` on a line or cue only when its recording is dry. State in its `place.referenceMeters` the distance at which it has its own level.

For samples outside the film's list, use `AutoMovieFilmSound.applyInteriorAcousticResponse`.

For deliberate quiet that triggers the silence check, add a `silence` interval to `delivery.allowances` under [assembly](../production/assembly.md#render). It covers only silence that the mixed soundtrack itself has. Confirm its effect in the decoded mix.

## Loudness record

Set the delivery intent’s `loudness` to the profile targets. Give dialogue a separate target when it has its own level. Verify the settings against the profile.

Regenerate a line the render refuses for its level nearer the dialogue target. `IAutoMovieLoudnessIntent` sets how the render brings the mix to the targets, and `IAutoMovieDeliveryContentAudit` names the loudness findings that block publication.

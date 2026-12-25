# Commissioned soundtrack

Plan tracks and [loudness](film-sound.md#loudness) against the [delivery profile](../production/project-context.md#the-delivery-profile). Follow [direct film speech](../video/rendering/speech.md) to time the mouths.

## Sound list

<!-- @reference `IAutoMovieFilmSound` and `IAutoMovieDeliveryContentAudit.IIntent` in `@automovie/interface`, and `IAutoMovieRenderFilmProduction.eventSound` and `playback` in `@automovie/render`. -->

Choose one route for a direct 3D film and verify the resulting streams against the profile.

- For a silent cut, omit `sound`, `eventSound` and `delivery.audio`.
- For a separately finished mix, set `delivery.audio.path` alone, and check played lines and cues against the screenplay.
- For an internal mix, supply `sound`, `eventSound` or both. With `eventSound: true`, the render mixes the sounds of events as heard from each shot's camera.

In `sound`, bind each synthesized line to its speaker and [adopted file and receipt](acquisition.md#take-adoption), and place live recordings as audio cues. A line plays at its own length from its start frame, so leave room before the next line and the film's end. Set `scoreDucking` to lower music under spoken lines, and use seeded `roomTone` when a scene needs a bed and lacks an ambience recording.

Give a line or cue a `place` when the audience should hear where it comes from, with a `cut: true` key where the camera changes. Omit `layout` for a stereo film, because the encoded film carries two channels either way.

### Events

<!-- @reference `IAutoMovieEventSound`, `IAutoMovieEventSoundRecording`, `IAutoMovieEventSoundGraph` and `AutoMovieAcousticMaterial` in `@automovie/interface`. -->

- Set `acoustic` on models and supports so that contacts sound from their materials, and an event's `sound.strike` when the impulse and time of its contact are known.
- Set `sound.source` to an adopted recording or a synthesis graph on a contact whose materials do not give the sound, and on every other event that should be heard, which is silent without one.
- Place an action sound without an event as an adopted cue at the played moment.

### Rooms

<!-- @reference `IAutoMovieSoundRoom`, `IAutoMovieFilmSound` and `IAutoMovieEventSound.room` in `@automovie/interface`, `AutoMovieFilmSoundRoom.faces` and `AutoMovieFilmSound.applyInteriorAcousticResponse` in `@automovie/film`, and `AutoMovieArchetypeSoundAbsorption` in `@automovie/archetypes`. -->

Declare in `sound.rooms` each place whose reverberation should be heard.

- When the walls of a building's room should be heard as the first echoes of events, make its `faces` with `AutoMovieFilmSoundRoom.faces` from the compiler's `environment.roomFaces`. For each material, return the row of `AutoMovieArchetypeSoundAbsorption.SURFACES` that is built like the surface, or null where none was measured.
- Raise `reflections` above 1 only when later echoes should be heard apart, because each step multiplies the work by the number of faces.
- Limit a room by `shots` or frames when the film plays in several places. Events take the first room that holds their shot and frame.
- Set an event's `sound.room` to null when its recording already carries a room. Set `room` on a line or cue only when its recording is dry.

## Silence and levels

For deliberate quiet that the silence check reports in `render-report.json`'s `findings`, add a `silence` [allowance](../production/assembly.md#black-still-and-silent-stretches).

Set the delivery intent's `loudness` to the profile targets, with a separate one for dialogue when it has its own level. When the render reports a line too far from the dialogue target, regenerate it closer to that level.

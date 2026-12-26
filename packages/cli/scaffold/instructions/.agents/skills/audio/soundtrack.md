# Commissioned soundtrack

Plan tracks and [loudness](film-sound.md#loudness) against the [delivery profile](../production/project-context.md#the-delivery-profile), and time mouths under [direct film speech](../video/rendering/speech.md).

## Sound list

<!-- @reference `IAutoMovieFilmSound` and `IAutoMovieDeliveryContentAudit.IIntent` in `@automovie/interface`, and `IAutoMovieRenderFilmProduction.eventSound` and `playback` in `@automovie/render`. -->

Choose one route for a direct 3D film and verify output streams against the profile:

- Silent cut: omit `sound`, `eventSound` and `delivery.audio`.
- Separately finished mix: set only `delivery.audio.path` and verify played lines and cues against the screenplay.
- Internal mix: supply `sound`, `eventSound` or both (`eventSound: true` mixes event sounds as heard from each shot camera).

In `sound`, bind each synthesized line to its speaker and [adopted file and receipt](acquisition.md#take-adoption), placing live recordings as audio cues. Leave room after each line's start frame for its full duration before the next line or film end. Use `scoreDucking` under spoken lines and seeded `roomTone` where a scene lacks recorded ambience.

Set `place` on localized lines or cues, adding `cut: true` at camera changes. Omit `layout` for stereo films.

### Events

<!-- @reference `IAutoMovieEventSound`, `IAutoMovieEventSoundRecording`, `IAutoMovieEventSoundGraph` and `AutoMovieAcousticMaterial` in `@automovie/interface`. -->

- Set `acoustic` on models and supports for material-driven contact sound, and `sound.strike` when contact impulse and time are known.
- Set `sound.source` to an adopted recording or synthesis graph on contacts whose materials cannot produce the sound and on every other audible event (which stays silent otherwise).
- Place non-event action sounds as adopted cues at their played instant.

### Rooms

<!-- @reference `IAutoMovieSoundRoom`, `IAutoMovieFilmSound` and `IAutoMovieEventSound.room` in `@automovie/interface`, `AutoMovieFilmSoundRoom.faces` and `AutoMovieFilmSound.applyInteriorAcousticResponse` in `@automovie/film`, and `AutoMovieArchetypeSoundAbsorption` in `@automovie/archetypes`. -->

Declare each reverberant place in `sound.rooms`:

- For building room echoes, build `faces` with `AutoMovieFilmSoundRoom.faces` from `compiler.environment.roomFaces`, mapping each material to the matching `AutoMovieArchetypeSoundAbsorption.SURFACES` row or `null` if unmeasured.
- Raise `reflections` above 1 only when later echoes must be distinct (cost multiplies by face count per bounce).
- Scope rooms by `shots` or frames in multi-location films (events use the first matching room).
- Set `sound.room` to `null` when an event recording already has room reverb, and assign `room` on lines or cues only for dry recordings.

## Silence and levels

Add a `silence` [allowance](../production/assembly.md#black-still-and-silent-stretches) only for deliberate quiet flagged in `render-report.json`'s `findings`. Set delivery intent `loudness` (and dialogue target if distinct) from the profile, regenerating lines the render reports too far from the dialogue target.

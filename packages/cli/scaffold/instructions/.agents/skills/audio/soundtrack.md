# Commissioned soundtrack

Plan tracks and [loudness](film-sound.md#loudness) against the [delivery profile](../production/project-context.md#the-delivery-profile), and time mouths under [direct film speech](../video/rendering/speech.md).

## Sound list

Choose one direct 3D route and verify output streams against the profile.

- For silence, omit `sound`, `eventSound` and `delivery.audio`.
- For a separately finished mix, set only `delivery.audio.path` and verify played lines and cues against the screenplay.
- For an internal mix, supply `sound`, `eventSound` or both. `eventSound: true` mixes events as heard from each shot camera.

For the internal mix, [classify each take](acquisition.md#eligibility-for-dialogue-lines) before placing lines and cues. Bind each eligible line to its speaker, file and receipt. Allow each line its full duration from its start frame until the next line or film end.

Use `scoreDucking` under spoken lines and seeded `roomTone` where a scene lacks recorded ambience.

Set `place` on localized lines or cues, adding `cut: true` at camera changes. Omit `layout` for stereo films.

### Events

- Set `acoustic` on models and supports for material-driven contact sound, and `sound.strike` when contact impulse and time are known.
- Set `sound.source` to an adopted recording or synthesis graph for contacts whose materials cannot produce the sound. Also set it for every audible non-contact event or it stays silent.
- Place non-event action sounds as adopted cues at their played instant.

### Rooms

Declare each reverberant place in `sound.rooms`.

- For building room echoes, derive `faces` with `AutoMovieFilmSoundRoom.faces` from `compiler.environment.roomFaces`. Map materials to matching `AutoMovieArchetypeSoundAbsorption.SURFACES` rows or `null` if unmeasured.
- Raise `reflections` above 1 only when later echoes must be distinct (cost multiplies by face count per bounce).
- Scope rooms by `shots` or frames in multi-location films (events use the first matching room).
- Set `sound.room` to `null` when an event recording already has room reverb, and assign `room` on lines or cues only for dry recordings.

## Silence and levels

Add a `silence` [allowance](../production/assembly.md#black-still-and-silent-stretches) only for deliberate quiet flagged in `render-report.json`'s `findings`.

Set delivery intent `loudness` and any distinct dialogue target from the profile. Regenerate lines flagged as too far from the dialogue target.

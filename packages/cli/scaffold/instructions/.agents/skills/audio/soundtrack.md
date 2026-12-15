# Commissioned soundtrack

Record tracks and [loudness](film-sound.md#loudness) in the [delivery profile](../production/project-context.md#the-delivery-profile). [Acquire](acquisition.md) recordings, [build effects](sound-effects.md) and [listen](listening.md#listening-and-acceptance) for acceptance.

A direct 3D film's dialogue belongs to its soundtrack. Follow [direct film speech](../video/rendering/speech.md#faces-and-speech) to time the mouths.

Use [music prompts](diffusion/prompts.md#music) for a generated score. Adopt it like any other take.

## Sound list

<!-- @reference `IAutoMovieFilmSound`, `IAutoMovieLowerFilmSoundEvents.IShot` and `IAutoMovieDeliveryContentAudit.IAllowance` in `@automovie/interface`, and `IAutoMovieRenderFilmProduction.eventSound` in `@automovie/render`. -->

Choose one route for a direct 3D film and verify the resulting streams against the profile.

- For a silent cut, leave `delivery.audio.required` false and omit `sound`, `eventSound` and `delivery.audio.path`.
- For a separately finished mix, set `delivery.audio.path`. The render refuses `sound` or `eventSound` alongside it. Check played lines and cues against the screenplay.
- For an internal mix, supply `sound`, `eventSound` or both.

For `sound`, supply `IAutoMovieFilmSound`. Bind each synthesized `lines` entry to its speaker and [adopted file and receipt](acquisition.md#take-adoption). Place live recordings as supported audio cues. Set score ducking as needed.

Use seeded `roomTone` when the scene needs a bed and lacks an ambience recording. Beds meeting on one frame crossfade.

A line plays at its own length from its start frame, so leave room before the next line and the film's end.

For `eventSound`, give each played shot’s contract and compiled source by shot ID. The render synthesizes events and footfalls on film frames from each shot’s camera perspective. It mixes them with `sound` when present. Place other action sounds as adopted cues at the played events. Listen for contact timing in the passage.

For deliberate quiet that triggers the silence check, add a `silence` interval to `delivery.allowances`. Confirm its effect in the decoded mix.

## Loudness record

Set the delivery intent’s `loudness` to the profile targets. Give dialogue a separate target when it has its own level. Without a record, the render defaults to −23 LUFS with 0.5 LU tolerance and a −1 dBTP limit under EBU R 128. Verify the settings against the profile.

The render levels each adopted line to the dialogue target and refuses a line that needs more than 12 dB either way. Regenerate such a line nearer the target. `IAutoMovieLoudnessIntent` sets how the render brings the mix to the targets, and `IAutoMovieDeliveryContentAudit` names the loudness findings that block publication.

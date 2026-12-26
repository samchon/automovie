# src/sound/AutoMovieFilmProductionSoundEvidenceRasters.ts#AutoMovieFilmProductionSoundEvidenceRasters

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The caller chooses a waveform or spectrogram. Each writer under `src/internal/sound-rasters` uses the corresponding dimensions when its caller supplies none. The origin of the samples never selects a size.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The delivery profile sets the waveform to 960 by 240 pixels and the spectrogram to 512 by 192 pixels. These are the required dimensions in Render's `resolveProductionPngProfile`. Each pixel occupies four RGBA bytes. An explicit raster request supplies its own dimensions.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/sound/AutoMovieFilmSound.test.ts` calls both writers without dimensions on silence and on a stereo pulse, checking width, height and byte count. It also renders mono and stereo tones with separate explicit sizes and checks the resulting buffers.

- satisfied: true

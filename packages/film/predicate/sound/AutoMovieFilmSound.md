# src/sound/AutoMovieFilmSound.ts#AutoMovieFilmSound.applyInteriorAcousticResponse

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the samples, the sample rate and the declared room's size, surfaces and absorption decide the tail. No action, body or object kind is read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Jot and Chaigne, the mean free path and Eyring are cited, but the 16 delay lines and their half-to-twice length spread (`src/internal/interior-acoustics/prepareLateTail.ts:45`) state no origin. Repair: state where both numbers come from and the room sizes they hold for.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

No test calls this member through `@automovie/film`. Only tests under `src/internal/interior-acoustics/` call the internal function. Repair: test it through the public name, over unrelated room sizes and absorptions, with the refusals.

- satisfied: false

# src/sound/AutoMovieFilmSound.ts#AutoMovieFilmSound.assertRasterInput

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the buffer, the sizes, the channel count and the caller's name for the source decide whether it throws. No action, body or object kind is read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Input validation; no method and no constant.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

No test calls this member. Repair: assert accepted and refused inputs through the public name.

- satisfied: false

# src/sound/AutoMovieFilmSound.ts#AutoMovieFilmSound.dialogueActivity

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the frame levels and the caller's range decide the activity. No action, body or object kind is read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The defaults `closedBelowDb = 27` and `openAboveDb = 3` (`src/internal/sound-mixing/dialogueActivity.ts:20`) and the silence floor `1e-7` (`:32`) state no origin. Repair: state each with its unit and the material it holds for.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

No test calls this member through `@automovie/film`. Only tests under `src/internal/sound-mixing/` call the internal function. Repair: test it through the public name, over unrelated level series and ranges.

- satisfied: false

# src/sound/AutoMovieFilmSound.ts#AutoMovieFilmSound.deriveSoundPropagation

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the source and listener positions, the declared propagation profile and reference distance decide the result. No action, body or object kind is read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The second distance law `1 / (1 + coefficient * metres^2)` (`src/internal/sound-propagation/levelAtDistance.ts:18`) names no work, and the decibel floor `1e-10` (`bandDecibels.ts:18`) states no origin. Repair: name or remove the law and state the floor.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

No test calls this member through `@automovie/film`. Only tests under `src/internal/sound-propagation/` call the internal function. Repair: test it through the public name, over unrelated positions and profiles.

- satisfied: false

# src/sound/AutoMovieFilmSound.ts#AutoMovieFilmSound.joinDialogueVisemes

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the declared visemes, line spans and rates decide the joined list. No action, body or object kind is read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Interval clipping in the given frame clock; nonpositive rates are refused.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

No test calls this member through `@automovie/film`. Only tests under `src/internal/dialogue-visemes/` call the internal function. Repair: test it through the public name, over unrelated spans and rates, with the refusals.

- satisfied: false

# src/sound/AutoMovieFilmSound.ts#AutoMovieFilmSound.masterProductionSound

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the mix, its sample rate and the declared loudness policy decide the master. No action, body or object kind is read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The limiter constants are explained, but the silence peak `1e-5` (`src/internal/sound-limiting/analyzeProductionSound.ts:48` and `:111`), the pass rule `errorFrames <= 1` (`:111`) and the margin `1 + 1e-5` (`masterProductionSound.ts:89`) state no origin. Repair: state each with its unit.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

No test calls this member through `@automovie/film`. Only tests under `src/internal/sound-limiting/` call the internal function. Repair: test it through the public name, over unrelated signals and policies, with the refusals.

- satisfied: false

# src/sound/AutoMovieFilmSound.ts#AutoMovieFilmSound.lipSyncWindowFrames

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the frame rate and the window in seconds decide the frame count. No action, body or object kind is read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Rounding a duration up to whole frames; a rate or window that gives no count throws `RangeError`, as documented.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/internal/lip-sync/measureLipSyncLag.test.ts:30` calls the public name with one input, 30000/1001 and 0.25 s, and asserts no refusal of this member. Repair: assert unrelated rates and windows and the `RangeError` cases.

- satisfied: false

# src/sound/AutoMovieFilmSound.ts#AutoMovieFilmSound.measureLipSyncLag

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the two caller series, the frame rate and the tolerance decide the lag; the series carry no rig. No action, body or object kind is read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The normalized cross-correlation names no work, and the constant-series limit `1e-24` (`src/internal/lip-sync/standardizeSeries.ts:12`) states no origin. Repair: add the reference and state the limit against the series' unit.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

No test calls this member through `@automovie/film`. Only tests under `src/internal/lip-sync/` call the internal function. Repair: test it through the public name, with constructed lags over unrelated series and rates, and the inconclusive cases.

- satisfied: false

# src/sound/AutoMovieFilmSound.ts#AutoMovieFilmSound.soundOpening

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the resolved rig's declared `sounds`, its coordinates and shares, the value array and the sound id decide the opening; which coordinates open a mouth is the rig's data.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The mean of the coordinate shares; an undeclared sound returns null.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

No test calls this member through `@automovie/film`. Only tests under `src/internal/lip-sync/` call the internal function. Repair: test it through the public name, over two unrelated rigs, including an undeclared sound.

- satisfied: false

# src/sound/AutoMovieFilmSound.ts#AutoMovieFilmSound.dialogueFrameLevels

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the clock, the line's frames and its samples decide the levels. No action, body or object kind is read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Root-mean-square level of each frame over exact sample ticks; no chosen constant.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

No test calls this member through `@automovie/film`. Only tests under `src/internal/sound-mixing/` call the internal function. Repair: test it through the public name, over unrelated rates, spans and sample lengths.

- satisfied: false

# src/sound/AutoMovieFilmSound.ts#AutoMovieFilmSound.phonemesToVisemes

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the declared line's phonemes, spans and clock decide the visemes. The table classifies speech sounds into the standard MPEG-4 classes; what each looks like comes from the rig. Judgement call: the standard itself groups sounds by lip, teeth and tongue positions, so this answer is for the supervisor to confirm.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The MPEG-4 viseme classes (ISO/IEC 14496-2, Annex C) with PanPhon features (MIT), referenced where the table stands.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

No test calls this member through `@automovie/film`. Only tests under `src/internal/dialogue-visemes/` call the internal function. Repair: test it through the public name, over unrelated phoneme strings and clocks, with the refusals.

- satisfied: false

# src/sound/AutoMovieFilmSound.ts#AutoMovieFilmSound.soundSpectrogram

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the samples, the picture size and the channel count decide the raster. No action, body or object kind is read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

A Hann-windowed short-time Fourier transform is drawn with the window period 255, the divisor 128, the floor `1e-7` and a 100 dB range (`src/internal/sound-rasters/soundSpectrogram.ts:31-33` and `:90-99`), with no work named and no origin stated. Repair: name the method and state each constant.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

No test calls this member. Repair: assert rasters of unrelated signals, sizes and channel counts through the public name.

- satisfied: false

# src/sound/AutoMovieFilmSound.ts#AutoMovieFilmSound.soundWaveform

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the samples, the picture size and the channel count decide the raster. No action, body or object kind is read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The 2 px edge margin (`src/internal/sound-rasters/soundWaveform.ts:33`) and the trace colour `75, 222, 190` (`:39`) state no origin. Repair: state them as design choices with their unit.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

No test calls this member through `@automovie/film`. Only tests under `src/internal/sound-rasters/` call the internal function. Repair: test it through the public name, over unrelated signals, sizes and channel counts.

- satisfied: false

# src/sound/AutoMovieFilmSound.ts#AutoMovieFilmSound.speechEndFrame

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the clock, the start frame and the sample count decide the end frame. No action, body or object kind is read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Exact sample ticks against the rational frame clock; the correction loop is bounded as documented.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

No test calls this member through `@automovie/film`. Only tests under `src/internal/sound-mixing/` call the internal function. Repair: test it through the public name, over unrelated rates and lengths.

- satisfied: false

# src/sound/AutoMovieFilmSound.ts#AutoMovieFilmSound.renderProductionSound

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the declared plan and the given dialogue and cue samples decide the mix. Contact sounds are keyed by declared material classes and stand-in cues by their declared bus, not by an action or body.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Constants without origin: `SPEECH_EDGE_SECONDS = 0.005` (`src/internal/sound-rendering/renderProductionSound.ts:45`), noise bound `0.999999` (`seededNoise.ts:11`), `RING = 8192` samples with no sizes it holds for (`src/internal/sound-spectrum/filterMinimumPhase.ts:67`), the `0.499` Nyquist clamp (`src/internal/sound-rendering/filterSound.ts:24`) and the silence peak `1e-5` (`src/internal/sound-limiting/analyzeProductionSound.ts:48`); the radix-2 FFT names no work. Repair: state each and add the reference.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/sound/AutoMovieFilmSound.test.ts` and `src/internal/sound-rendering/renderProductionSound.test.ts` call the public member (through the `requireProductionSoundMix` fixture) over cues, dialogue, events, frame rates, rooms and refused spans, and `packages/exchange/src/audio/AutoMovieIngestAudio.test.ts` calls it from another package.

- satisfied: true

# src/sound/AutoMovieFilmSound.ts#AutoMovieFilmSound.createLoudnessMeter

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the channel layout and the sample rate decide the meter. No action, body or object kind is read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

ITU-R BS.1770-5 channel weights, K-weighting, gating and true peak, cited, with libebur128 as the reference implementation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`packages/host/src/internal/render/renderVideoImplementation.test.ts:1244` only injects it as a dependency and asserts no reading; the meter tests import internal files. Repair: assert readings through the public name over unrelated layouts and rates.

- satisfied: false

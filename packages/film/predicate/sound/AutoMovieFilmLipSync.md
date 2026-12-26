# src/sound/AutoMovieFilmLipSync.ts#AutoMovieFilmLipSync.leadMilliseconds

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`measureLipSyncLag` compares the signed offset of two measured activity series with this lower bound. It receives no identity of the performer or channel carrier.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The detectability threshold in ITU-R BT.1359-1 allows audio to lead the picture by 45 ms. Film measures sound time minus picture time, making the inclusive lower limit −45 ms.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The public tolerance case in `src/sound/AutoMovieFilmSound.test.ts` moves one pulse nine and ten frames ahead at 200 fps. The measured −45 ms passes and −50 ms fails.

- satisfied: true

# src/sound/AutoMovieFilmLipSync.ts#AutoMovieFilmLipSync.lagMilliseconds

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The upper bound applies to a measured lag after conversion from frames to milliseconds. The only signal inputs to the measurement are the channel and level series.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

ITU-R BT.1359-1 gives a detectable sound delay of 125 ms. The comparison in `src/internal/lip-sync/measureLipSyncLag.ts` includes a lag exactly on that limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/sound/AutoMovieFilmSound.test.ts` delays a single peak by 25 and 26 frames at 200 fps. It checks the measured milliseconds and opposite verdicts at 125 and 130 ms.

- satisfied: true

# src/sound/AutoMovieFilmLipSync.ts#AutoMovieFilmLipSync.windowSeconds

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The delivery window expands both sides of a speech span. Only the clock and the chosen duration determine the number of frames.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The delivery profile searches twice the 125 ms lag allowance in either direction. `lipSyncWindowFrames` rounds the 0.25 s reach upward to include the last interval. The lag search stops at the last overlapping pair of samples.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/sound/AutoMovieFilmSound.test.ts` supplies the published reach at 24 and 60 fps and checks six and fifteen frames. It uses the same reach at 200 fps to observe failures outside both accepted limits.

- satisfied: true

# src/sound/AutoMovieFilmLipSync.ts#AutoMovieFilmLipSync.minimumCorrelation

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The measured peak of the normalized activity series determines whether there is enough signal to judge the lag. The threshold applies equally to either sign of the lag.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Film's delivery profile chooses a dimensionless peak of 0.3 for Lewis's normalized cross-correlation. A weaker peak gives an inconclusive measurement. The ITU timing limits apply only once the peak qualifies.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/sound/AutoMovieFilmSound.test.ts` checks weak alternating and four-phase signals at 4 fps. Both have variance, yet the measured peak is below the cutoff. Shifted isolated pulses at 200 fps support definite verdicts.

- satisfied: true

# src/sound/AutoMovieFilmLipSync.ts#AutoMovieFilmLipSync.ITolerance.leadMilliseconds

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

This field describes the earliest acceptable sound time relative to the corresponding picture. It is a duration independent of how either track was produced.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

In the public tolerance record, negative milliseconds denote an advance. The lower limit follows the audio-leading case of ITU-R BT.1359-1. Converting a lag in frames uses 1000 milliseconds per second divided by the frame rate.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/sound/AutoMovieFilmSound.test.ts` reads the lower limit through a typed tolerance record and verifies the last admitted lead and the first earlier frame with the public measurement operation.

- satisfied: true

# src/sound/AutoMovieFilmLipSync.ts#AutoMovieFilmLipSync.ITolerance.lagMilliseconds

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The field describes a maximum positive delay on the same axis used for the advance. It depends on the delivery contract alone.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The sound-following case of ITU-R BT.1359-1 sets the inclusive lag bound. The public record stores milliseconds so changing frame rate preserves its duration.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The typed record in `src/sound/AutoMovieFilmSound.test.ts` reports 125 ms. The test checks two shifted waveforms separated by one frame across that boundary, as well as offsets of the opposite sign.

- satisfied: true

# src/sound/AutoMovieFilmLipSync.ts#AutoMovieFilmLipSync.ITolerance.windowSeconds

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

This field supplies a search duration to the measurement. It is independent of the speaker, the animation and the number of seconds of available signal.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

`src/internal/lip-sync/lipSyncWindowFrames.ts` takes the ceiling of seconds times frames per second. Nonpositive inputs or a count outside the safe integer range cannot define a finite search window and raise a range error.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The public record in `src/sound/AutoMovieFilmSound.test.ts` determines the search reach for two different clocks. The signed window cases separately vary the signs of duration and frame rate.

- satisfied: true

# src/sound/AutoMovieFilmLipSync.ts#AutoMovieFilmLipSync.ITolerance.minimumCorrelation

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

This caller-supplied number sets the weakest peak that supports a timing verdict. It carries no channel or event identifier.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

`measureLipSyncLag` compares the best dimensionless normalized cross-correlation with the requested minimum. Constant inputs cannot be standardized. Both a missing peak and a peak below the minimum produce an inconclusive result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/sound/AutoMovieFilmSound.test.ts` passes the field from the tolerance record into both the weak two-pattern case and the isolated pulse cases. It checks the weak peak and the absence of a constant channel separately.

- satisfied: true

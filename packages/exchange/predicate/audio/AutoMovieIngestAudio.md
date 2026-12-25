# src/audio/AutoMovieIngestAudio.ts#AutoMovieIngestAudio.describeWaveMetadata

## @evidence .agents/skills/contracts/clauses.md#format-decides

Only the declared chunk sizes, sample rates and speaker layout given by the caller decide the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings

`src/internal/wave/admitWaveMetadata.ts` requires both `sourceRate` and `outputRate` to be positive safe integers (`Number.isSafeInteger(rate) && rate > 0`), returning `null` for non-finite, fractional, zero, negative, or out-of-range rates.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The RIFF 32-bit size limit and the default speaker masks are the WAVE format's and are documented; a value outside them returns null.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/internal/wave/admitWaveMetadata.test.ts` calls `AutoMovieIngestAudio.describeWaveMetadata` across mono, stereo, 6-channel surround, the RIFF byte-rate boundary, and non-finite, fractional, zero, negative and unsafe-integer rates.

- satisfied: true

# src/audio/AutoMovieIngestAudio.ts#AutoMovieIngestAudio.decodeSound

## @evidence .agents/skills/contracts/clauses.md#format-decides

The WAVE chunks and the caller's rate, matrix and byte budget decide the result. No file or subject name is read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings

`src/internal/wave/readWaveChannels.ts` checks every decoded sample (including binary32 overflow from 64-bit floats) for finiteness, writes 0 for non-finite samples and reports `data.channel[c].frame[f]` in `findings`; `src/internal/wave/fitWaveMatrix.ts` replaces non-finite mix weights with 0 and reports `matrix[r][c]`; and `src/internal/wave/mixChannels.ts` guards every multiply and binary32 sum against non-finite values.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The WAVE layout and the resampling method are cited (Smith and Gossett, ICASSP 1984; Oppenheim and Schafer; Crochiere and Rabiner; torchaudio), but the chosen values have no origin: the rolloff `0.9` (`src/internal/wave/resampleProductionAudio.ts:34`), the 80 dB stopband and density 512 (`src/internal/wave/RESAMPLE_KERNEL.ts:14-15`) and 32 zero crossings (`src/internal/wave/RESAMPLE_ZERO_CROSSINGS.ts:8`). Repair: state the source or measurement behind each value and the rates it holds for.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/internal/wave/decodeWaveSound.test.ts` calls the public function across sample widths, surround layouts, RF64, contradictory headers and the byte budget. Passed in CI `unit (rest)` (job `160235514070`, commit `0c3c9c9833`).

- satisfied: true

# src/audio/AutoMovieIngestAudio.ts#AutoMovieIngestAudio.decodeAsset

## @evidence .agents/skills/contracts/clauses.md#format-decides

The WAVE chunks and the caller's rate and matrix decide the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings

`src/internal/wave/readWaveChannels.ts` checks every decoded sample (including binary32 overflow from 64-bit floats) for finiteness, writes 0 for non-finite samples and reports `data.channel[c].frame[f]` in `findings`; `src/internal/wave/fitWaveMatrix.ts` replaces non-finite mix weights with 0 and reports `matrix[r][c]`; and `src/internal/wave/mixChannels.ts` guards every multiply and binary32 sum against non-finite values.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The WAVE layout and the resampling method are cited (Smith and Gossett, ICASSP 1984; Oppenheim and Schafer; Crochiere and Rabiner; torchaudio), but the chosen values have no origin: the rolloff `0.9` (`src/internal/wave/resampleProductionAudio.ts:34`), the 80 dB stopband and density 512 (`src/internal/wave/RESAMPLE_KERNEL.ts:14-15`) and 32 zero crossings (`src/internal/wave/RESAMPLE_ZERO_CROSSINGS.ts:8`). Repair: state the source or measurement behind each value and the rates it holds for.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/audio/AutoMovieIngestAudio.test.ts` and `src/internal/wave/decodeWaveSound.test.ts` call the public function with unrelated widths, rates and layouts. Passed in CI `unit (rest)` (job `160235514070`, commit `0c3c9c9833`).

- satisfied: true

# src/audio/AutoMovieIngestAudio.ts#AutoMovieIngestAudio.admitRecording

## @evidence .agents/skills/contracts/clauses.md#format-decides

The declared line, the WAVE bytes and the receipt's JSON decide the result. The origin is carried unread.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings

The sound comes from the same WAVE decoding (`readWaveChannels.ts`, `fitWaveMatrix.ts`, `mixChannels.ts`), which checks every sample and mix weight for finiteness, writes 0 for non-finite values and names the channel/frame or matrix slot in `findings`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The WAVE layout and the resampling method are cited (Smith and Gossett, ICASSP 1984; Oppenheim and Schafer; Crochiere and Rabiner; torchaudio), but the chosen values have no origin: the rolloff `0.9` (`src/internal/wave/resampleProductionAudio.ts:34`), the 80 dB stopband and density 512 (`src/internal/wave/RESAMPLE_KERNEL.ts:14-15`) and 32 zero crossings (`src/internal/wave/RESAMPLE_ZERO_CROSSINGS.ts:8`). Repair: state the source or measurement behind each value and the rates it holds for.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/internal/speech/admitRecordedLine.test.ts` calls the public function on one mono 24 kHz sound of four samples and varies only the receipt. Repair: add unrelated sounds (channels, rates, widths, lengths).

- satisfied: false

# src/audio/AutoMovieIngestAudio.ts#AutoMovieIngestAudio.admitReceipt

## @evidence .agents/skills/contracts/clauses.md#format-decides

The declared line, the WAVE bytes, the output rate and the receipt's JSON decide the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings

The sound comes from the same WAVE decoding (`src/internal/speech/admitDialogueReceipt.ts`, `readWaveChannels.ts`, `fitWaveMatrix.ts`, `mixChannels.ts`), which checks every sample and mix weight for finiteness, writes 0 for non-finite values and names the channel/frame or matrix slot in `findings`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The WAVE layout and the resampling method are cited (Smith and Gossett, ICASSP 1984; Oppenheim and Schafer; Crochiere and Rabiner; torchaudio), but the chosen values have no origin: the rolloff `0.9` (`src/internal/wave/resampleProductionAudio.ts:34`), the 80 dB stopband and density 512 (`src/internal/wave/RESAMPLE_KERNEL.ts:14-15`) and 32 zero crossings (`src/internal/wave/RESAMPLE_ZERO_CROSSINGS.ts:8`). Repair: state the source or measurement behind each value and the rates it holds for.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

No test calls the public function; `src/internal/speech/admitDialogueReceipt.test.ts` calls the internal one. Repair: call `AutoMovieIngestAudio.admitReceipt` on unrelated sounds, rates and receipts.

- satisfied: false

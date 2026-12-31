import type { IAutoMovieWorkObserver } from "@automovie/interface";

import { channelWeights } from "../loudness-metering/channelWeights";
import { integratedLoudnessOf } from "../loudness-metering/integratedLoudnessOf";
import { measureIntegratedLoudness } from "../loudness-metering/measureIntegratedLoudness";
import { pushLoudnessSamples } from "../loudness-metering/pushLoudnessSamples";
import { withLoudnessMeter } from "../loudness-metering/withLoudnessMeter";
import type { ISoundStage } from "../spatial-sound/ISoundStage";
import { STEREO_STAGE } from "../spatial-sound/STEREO_STAGE";
import type { ILevelProductionDialogueLineResult } from "./ILevelProductionDialogueLineResult";

/**
 * Measure one dialogue line as the mixer places it, with its levelling gain.
 *
 * The mixer plays a mono line without a place equally from every full-range
 * loudspeaker, so the line is measured as all of them play it. In a stereo pair
 * that reads 3.01 LU above the same samples measured as mono. A line shorter than
 * one 400 ms gating block is measured as one block over its whole length. The
 * gain is the target minus the measured loudness, whatever its size.
 *
 * When channel gains are constant across the line, K-weighting runs once on the
 * mono samples and scales the block energies by the weighted squared channel
 * gains instead of filtering every channel separately.
 *
 * @param samples The mono samples, after their edge fade.
 * @param sampleRate Samples per second.
 * @param targetLufs The dialogue target in LUFS.
 * @param stage The loudspeakers that play the line.
 * @param gainsAt The gain of each channel at a sample, read in rising order.
 * @param constantGains Fixed per-channel gains when placement does not move.
 * @param work Current measurement of filter and placement work.
 * @returns The line's loudness as placed in LUFS and its gain in dB, or null
 *   when no block reaches the −70 LUFS absolute gate.
 */
export function levelProductionDialogueLine(
  samples: Float32Array<ArrayBufferLike>,
  sampleRate: number,
  targetLufs: number,
  { channels, everywhere, speakers }: ISoundStage = STEREO_STAGE,
  gainsAt?: (at: number) => ArrayLike<number>,
  constantGains?: ArrayLike<number>,
  work?: IAutoMovieWorkObserver,
): ILevelProductionDialogueLineResult | null {
  const fixed: ArrayLike<number> | undefined =
    constantGains ?? (gainsAt === undefined ? everywhere : undefined);
  if (fixed !== undefined) {
    const weights: readonly number[] = channelWeights(speakers);
    let weightedPower: number = 0;
    for (let channel: number = 0; channel < channels; ++channel) {
      const gain: number = fixed[channel]!;
      weightedPower += weights[channel]! * gain * gain;
    }
    if (weightedPower <= 0) return null;
    const measuredLufs: number | null = measureIntegratedLoudness(
      samples,
      sampleRate,
      1,
      work,
      Math.sqrt(weightedPower),
    );
    return measuredLufs === null
      ? null
      : { measuredLufs, gainDb: targetLufs - measuredLufs };
  }
  const measuredLufs: number | null = withLoudnessMeter(
    speakers,
    sampleRate,
    false,
    work,
    (state) => {
      // Round each placed sample to PCM precision before the continuous filter.
      const frames: number = Math.min(samples.length, Math.max(1, state.nextSubBlockFrame));
      const release = work?.reserve(frames * channels * Float32Array.BYTES_PER_ELEMENT);
      try {
        const placed = new Float32Array(frames * channels);
        for (let start: number = 0; start < samples.length; start += frames) {
          const end: number = Math.min(start + frames, samples.length);
          const used: number = (end - start) * channels;
          work?.debit("operations", used);
          work?.debit("traversed", (end - start + used) * Float32Array.BYTES_PER_ELEMENT);
          for (let at: number = start; at < end; ++at) {
            const value: number = samples[at]!;
            const gains: ArrayLike<number> = gainsAt!(at);
            for (let channel: number = 0; channel < channels; ++channel)
              placed[(at - start) * channels + channel] = value * gains[channel]!;
          }
          work?.debit("operations", used);
          work?.debit("traversed", used * Float32Array.BYTES_PER_ELEMENT);
          pushLoudnessSamples(state, used === placed.length ? placed : placed.subarray(0, used));
        }
      } finally {
        release?.();
      }
      return integratedLoudnessOf(state);
    },
  );
  return measuredLufs === null
    ? null
    : { measuredLufs, gainDb: targetLufs - measuredLufs };
}

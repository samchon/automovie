import { channelWeights } from "../loudness-metering/channelWeights";
import { createLoudnessMeterState } from "../loudness-metering/createLoudnessMeterState";
import { integratedLoudnessOf } from "../loudness-metering/integratedLoudnessOf";
import { measureIntegratedLoudness } from "../loudness-metering/measureIntegratedLoudness";
import { pushLoudnessSamples } from "../loudness-metering/pushLoudnessSamples";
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
    const state = createLoudnessMeterState(1, sampleRate, false);
    pushLoudnessSamples(state, samples);
    const measuredLufs: number | null = integratedLoudnessOf(
      state,
      Math.sqrt(weightedPower),
    );
    return measuredLufs === null
      ? null
      : { measuredLufs, gainDb: targetLufs - measuredLufs };
  }
  const placed: Float32Array = new Float32Array(samples.length * channels);
  for (const [at, value] of samples.entries()) {
    const gains: ArrayLike<number> = gainsAt!(at);
    for (let channel: number = 0; channel < channels; ++channel)
      placed[at * channels + channel] = value * gains[channel]!;
  }
  const measuredLufs: number | null = measureIntegratedLoudness(
    placed,
    sampleRate,
    speakers,
  );
  return measuredLufs === null
    ? null
    : { measuredLufs, gainDb: targetLufs - measuredLufs };
}

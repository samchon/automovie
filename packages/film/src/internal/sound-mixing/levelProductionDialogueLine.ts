import { measureIntegratedLoudness } from "../loudness-metering/measureIntegratedLoudness";
import type { ISoundStage } from "../spatial-sound/ISoundStage";
import { STEREO_STAGE } from "../spatial-sound/STEREO_STAGE";
import type { ILevelProductionDialogueLineResult } from "./ILevelProductionDialogueLineResult";

/**
 * Measure one dialogue line as the mixer places it, with its levelling gain.
 *
 * The mixer plays a mono line equally from every full-range loudspeaker, so the
 * line is measured as all of them play it. In a stereo pair that reads 3.01 LU
 * above the same samples measured as mono. A line shorter than one 400 ms gating block is measured as
 * one block over its whole length. The gain is the target minus the measured
 * loudness, whatever its size.
 *
 * @param samples The mono samples, after their edge fade.
 * @param sampleRate Samples per second.
 * @param targetLufs The dialogue target in LUFS.
 * @param stage The loudspeakers that play the line.
 * @returns The line's loudness as placed in LUFS and its gain in dB, or null
 *   when no block reaches the −70 LUFS absolute gate.
 */
export function levelProductionDialogueLine(
  samples: Float32Array<ArrayBufferLike>,
  sampleRate: number,
  targetLufs: number,
  { channels, everywhere, speakers }: ISoundStage = STEREO_STAGE,
): ILevelProductionDialogueLineResult | null {
  const placed: Float32Array = new Float32Array(samples.length * channels);
  for (let index: number = 0; index < placed.length; ++index)
    placed[index] = samples[Math.floor(index / channels)]! * everywhere[index % channels]!;
  const measuredLufs: number | null = measureIntegratedLoudness(placed, sampleRate, speakers);
  return measuredLufs === null
    ? null
    : { measuredLufs, gainDb: targetLufs - measuredLufs };
}

import { measureIntegratedLoudness } from "../loudness-metering/measureIntegratedLoudness";
import type { ILevelProductionDialogueLineResult } from "./ILevelProductionDialogueLineResult";

/**
 * Measure one dialogue line as the mixer places it, with its levelling gain.
 *
 * The mixer adds a mono line equally to both channels, so the line is measured
 * as that dual-mono stereo pair, which reads 3.01 LU above the same samples
 * measured as mono. A line shorter than one 400 ms gating block is measured as
 * one block over its whole length. The gain is the target minus the measured
 * loudness, whatever its size.
 *
 * @param samples The mono samples at 48 kHz, after their edge fade.
 * @param targetLufs The dialogue target in LUFS.
 * @returns The line's loudness as placed in LUFS and its gain in dB, or null
 *   when no block reaches the −70 LUFS absolute gate.
 */
export function levelProductionDialogueLine(
  samples: Float32Array<ArrayBufferLike>,
  targetLufs: number,
): ILevelProductionDialogueLineResult | null {
  const placed: Float32Array = new Float32Array(samples.length * 2);
  for (let index: number = 0; index < samples.length; ++index)
    placed[index * 2] = placed[index * 2 + 1] = samples[index]!;
  const measuredLufs: number | null = measureIntegratedLoudness(placed);
  return measuredLufs === null
    ? null
    : { measuredLufs, gainDb: targetLufs - measuredLufs };
}

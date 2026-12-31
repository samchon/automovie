import { bandGainDecibels } from "./bandGainDecibels";
import { interpolateBandDecibels } from "./interpolateBandDecibels";

/**
 * Prepare the level in decibels at any frequency from the levels of bands.
 *
 * It is interpolated over the logarithm of the frequency between two centres and
 * constant beyond the first and the last. The bands lie by rising frequency.
 */
export function bandDecibels(
  bands: readonly { readonly hz: number; readonly gain: number }[],
): (hz: number) => number {
  const frequencies: Float64Array = new Float64Array(bands.length);
  const levels: Float64Array = new Float64Array(bands.length);
  for (const [i, { hz, gain }] of bands.entries()) {
    frequencies[i] = hz;
    levels[i] = bandGainDecibels(gain);
  }
  return interpolateBandDecibels(frequencies, levels);
}

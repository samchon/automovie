import { TRUE_PEAK_TAP_COUNT } from "../sound-limiting/TRUE_PEAK_TAP_COUNT";
import { truePeakBetween } from "../sound-limiting/truePeakBetween";

export function advanceTruePeakRing(
  ring: Float64Array,
  at: Int32Array,
  channel: number,
  sample: number,
): number {
  const base: number = channel * TRUE_PEAK_TAP_COUNT * 2;
  const write: number = at[channel]!;
  ring[base + write] = sample;
  ring[base + write + TRUE_PEAK_TAP_COUNT] = sample;
  at[channel] = (write + 1) % TRUE_PEAK_TAP_COUNT;
  return truePeakBetween(ring, base + at[channel]!, 1);
}

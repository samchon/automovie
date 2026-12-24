import { TRUE_PEAK_TAP_COUNT } from "./TRUE_PEAK_TAP_COUNT";
import { truePeakBetween } from "./truePeakBetween";

/** Measure one channel's interpolation window, zero-padding either end of the PCM. */
export function readPaddedTruePeakWindow(
  pcm: Float32Array,
  first: number,
  channel: number,
  edge: Float64Array,
  channels: number = 2,
): number {
  const frames: number = pcm.length / channels;
  for (let tap: number = 0; tap < TRUE_PEAK_TAP_COUNT; ++tap) {
    const at: number = first + tap;
    edge[tap] = at >= 0 && at < frames ? pcm[at * channels + channel]! : 0;
  }
  return truePeakBetween(edge, 0, 1);
}

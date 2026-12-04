import { truePeakBetween } from "../../sound/internal/truePeakBetween";
import { TRUE_PEAK_TAP_COUNT } from "./TRUE_PEAK_TAP_COUNT";

/** Measure a stereo interpolation window, zero-padding either end of the PCM. */
export function readPaddedTruePeakWindow(
  pcm: Float32Array,
  first: number,
  channel: number,
  edge: Float64Array,
): number {
  const frames: number = pcm.length / 2;
  for (let tap: number = 0; tap < TRUE_PEAK_TAP_COUNT; ++tap) {
    const at: number = first + tap;
    edge[tap] = at >= 0 && at < frames ? pcm[at * 2 + channel]! : 0;
  }
  return truePeakBetween(edge, 0, 1);
}

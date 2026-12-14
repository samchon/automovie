import { TRUE_PEAK_TAP_COUNT } from "./TRUE_PEAK_TAP_COUNT";
import { readPaddedTruePeakWindow } from "./readPaddedTruePeakWindow";
import { truePeakBetween } from "./truePeakBetween";

/**
 * Write each frame's peak over both channels, the sample and the interpolants
 * toward the next frame, into `peaks`, and return the largest.
 *
 * The interpolator window of frame `n` is frames `n − 11` to `n + 12`; near
 * either end of the master the window is copied with zeros outside it.
 */
export function measureTruePeakFrames(
  pcm: Float32Array,
  peaks: Float32Array,
): number {
  const frames: number = peaks.length;
  const edge: Float64Array = new Float64Array(TRUE_PEAK_TAP_COUNT);
  let largest: number = 0;
  for (let frame: number = 0; frame < frames; ++frame) {
    const samplePeak: number = Math.max(
      Math.abs(pcm[frame * 2]!),
      Math.abs(pcm[frame * 2 + 1]!),
    );
    const first: number = frame - (TRUE_PEAK_TAP_COUNT / 2 - 1);
    const peak: number =
      first >= 0 && first + TRUE_PEAK_TAP_COUNT <= frames
        ? Math.max(
            samplePeak,
            truePeakBetween(pcm, first * 2, 2),
            truePeakBetween(pcm, first * 2 + 1, 2),
          )
        : Math.max(
            samplePeak,
            readPaddedTruePeakWindow(pcm, first, 0, edge),
            readPaddedTruePeakWindow(pcm, first, 1, edge),
          );
    peaks[frame] = peak;
    largest = Math.max(largest, peak);
  }
  return largest;
}

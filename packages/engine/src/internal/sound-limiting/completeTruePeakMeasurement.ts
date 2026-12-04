import { readPaddedTruePeakWindow } from "./readPaddedTruePeakWindow";
import { TRUE_PEAK_TAP_COUNT } from "./TRUE_PEAK_TAP_COUNT";

/** Include the interpolants in the leading zero-padded interval of a master. */
export function completeTruePeakMeasurement(
  pcm: Float32Array,
  peak: number,
): number {
  const edge: Float64Array = new Float64Array(TRUE_PEAK_TAP_COUNT);
  let largest: number = peak;
  for (let frame = -TRUE_PEAK_TAP_COUNT / 2; frame < 0; ++frame) {
    const first: number = frame - (TRUE_PEAK_TAP_COUNT / 2 - 1);
    largest = Math.max(
      largest,
      readPaddedTruePeakWindow(pcm, first, 0, edge),
      readPaddedTruePeakWindow(pcm, first, 1, edge),
    );
  }
  return largest;
}

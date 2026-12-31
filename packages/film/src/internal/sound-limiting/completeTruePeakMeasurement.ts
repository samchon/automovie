import type { IAutoMovieWorkObserver } from "@automovie/interface";

import { TRUE_PEAK_TAP_COUNT } from "./TRUE_PEAK_TAP_COUNT";
import { readPaddedTruePeakWindow } from "./readPaddedTruePeakWindow";

/** Include the interpolants in the leading zero-padded interval of a master. */
export function completeTruePeakMeasurement(
  pcm: Float32Array,
  peak: number,
  channels: number = 2,
  work?: IAutoMovieWorkObserver,
): number {
  const release = work?.reserve(TRUE_PEAK_TAP_COUNT * Float64Array.BYTES_PER_ELEMENT);
  try {
    const edge: Float64Array = new Float64Array(TRUE_PEAK_TAP_COUNT);
    let largest: number = peak;
    work?.debit("operations", channels * (TRUE_PEAK_TAP_COUNT / 2));
    for (let frame = -TRUE_PEAK_TAP_COUNT / 2; frame < 0; ++frame) {
      const first: number = frame - (TRUE_PEAK_TAP_COUNT / 2 - 1);
      for (let channel: number = 0; channel < channels; ++channel)
        largest = Math.max(
          largest,
          readPaddedTruePeakWindow(pcm, first, channel, edge, channels),
        );
    }
    return largest;
  } finally {
    release?.();
  }
}

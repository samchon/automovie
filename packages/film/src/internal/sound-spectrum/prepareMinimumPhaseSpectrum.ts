import type { IAutoMovieWorkObserver } from "@automovie/interface";

import type { IFourier } from "./IFourier";
import type { IMinimumPhaseSpectrum } from "./IMinimumPhaseSpectrum";

/**
 * Compute the log-magnitude and causal minimum-phase half-spectrum of a real
 * frequency response in decibels using two transforms.
 *
 * Because the cepstral fold is linear, scaling the returned `logMag` and
 * `minPhase` by a positive factor yields the exact minimum-phase spectrum of
 * any response whose decibel loss is proportional (such as air absorption over
 * distance before clamping).
 */
export function prepareMinimumPhaseSpectrum(
  decibels: (hz: number) => number,
  sampleRate: number,
  fourier: IFourier,
  work?: IAutoMovieWorkObserver,
): IMinimumPhaseSpectrum {
  const { size }: IFourier = fourier;
  const half: number = size / 2;
  const release: (() => void) | undefined = work?.reserve(2 * size * Float64Array.BYTES_PER_ELEMENT);
  try {
    const filterRe: Float64Array = new Float64Array(size);
    const filterIm: Float64Array = new Float64Array(size);
    work?.debit("operations", half + 1);
    work?.debit("traversed", 2 * (half + 1) * Float64Array.BYTES_PER_ELEMENT);
    for (let k: number = 0; k <= half; ++k) {
      const logarithm: number = (decibels((k * sampleRate) / size) * Math.LN10) / 20;
      filterRe[k] = logarithm;
      filterRe[(size - k) % size] = logarithm;
    }
    fourier.inverse(filterRe, filterIm, work);
    work?.debit("operations", half - 1);
    work?.debit("traversed", (size + 3 * (half - 1)) * Float64Array.BYTES_PER_ELEMENT);
    filterIm.fill(0);
    for (let n: number = 1; n < half; ++n) filterRe[n] = 2 * filterRe[n]!;
    filterRe.fill(0, half + 1);
    fourier.forward(filterRe, filterIm, work);
    work?.debit("traversed", 4 * (half + 1) * Float64Array.BYTES_PER_ELEMENT);
    return {
      logMag: filterRe.slice(0, half + 1),
      minPhase: filterIm.slice(0, half + 1),
    };
  } finally {
    release?.();
  }
}

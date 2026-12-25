import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IFourier } from "./IFourier";
import { prepareFourier } from "./prepareFourier";

/**
 * Give each frequency of a signal its declared level, without a delay.
 *
 * The filter is the one of minimum phase: its answer starts with the signal and
 * is as short as its levels allow. Its spectrum comes from the levels alone. The
 * cepstrum, which is the inverse transform of the logarithm of the levels, has
 * its second half folded onto the first, and the exponential of its transform
 * is the filter.
 *
 * @reference Smith, "Spectral Audio Signal Processing", section "Minimum-Phase
 *   and Causal Cepstra",
 *   https://ccrma.stanford.edu/~jos/sasp/Minimum_Phase_Causal_Cepstra.html
 * @param samples The signal.
 * @param decibels The finite level of the filter at each frequency in hertz, of
 *   which the first is zero.
 * @param sampleRate Samples per second.
 * @returns The filtered signal with the ring of the filter after it.
 */
export function filterMinimumPhase(
  samples: Float64Array,
  decibels: (hz: number) => number,
  sampleRate: number,
): Float64Array {
  const fourier: IFourier = prepareFourier(samples.length + RING);
  const { size } = fourier;
  const filterRe: Float64Array = new Float64Array(size);
  const filterIm: Float64Array = new Float64Array(size);
  for (let k: number = 0; k <= size / 2; ++k) {
    const logarithm: number = (decibels((k * sampleRate) / size) *
      Math.LN10) /
      20;
    filterRe[k] = logarithm;
    filterRe[(size - k) % size] = logarithm;
  }
  fourier.inverse(filterRe, filterIm);
  filterIm.fill(0);
  for (let n: number = 1; n < size / 2; ++n) filterRe[n] = 2 * filterRe[n]!;
  filterRe.fill(0, size / 2 + 1);
  fourier.forward(filterRe, filterIm);

  const re: Float64Array = new Float64Array(size);
  const im: Float64Array = new Float64Array(size);
  re.set(samples);
  fourier.forward(re, im);
  for (let k: number = 0; k < size; ++k) {
    const gain: number = AutoMovieGeometryMath.exp(filterRe[k]!);
    const a: number = gain * AutoMovieGeometryMath.cos(filterIm[k]!);
    const b: number = gain * AutoMovieGeometryMath.sin(filterIm[k]!);
    const x: number = re[k]!;
    const y: number = im[k]!;
    re[k] = x * a - y * b;
    im[k] = x * b + y * a;
  }
  fourier.inverse(re, im);
  return re.slice(0, samples.length + RING);
}

/**
 * Zero-padded impulse-response ring tail in samples (`8192` samples: `170.7 ms`
 * at 48 kHz / `185.8 ms` at 44.1 kHz, giving `<= 5.86 Hz` FFT bin spacing and
 * spanning over 8 cycles of the lowest audible octave at ~47 Hz). Holds for
 * smooth octave-band attenuation curves across standard audio sample rates
 * (22.05-96 kHz); the returned array is truncated at `samples.length + RING`.
 */
const RING: number = 8192;

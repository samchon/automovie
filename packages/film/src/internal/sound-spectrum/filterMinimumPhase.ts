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
 * is the filter. The signal passes it in parts as long as the ring of the filter, so
 * that the transforms keep their size however long the signal is.
 *
 * @reference Smith, "Spectral Audio Signal Processing", section "Minimum-Phase
 *   and Causal Cepstra",
 *   https://ccrma.stanford.edu/~jos/sasp/Minimum_Phase_Causal_Cepstra.html
 * @reference Smith, "Spectral Audio Signal Processing", section "Overlap-Add
 *   Decomposition",
 *   https://ccrma.stanford.edu/~jos/sasp/Overlap_Add_Decomposition.html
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
  const fourier: IFourier = prepareFourier(2 * RING);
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
  // The filter is real, so its upper half mirrors its lower one.
  for (let k: number = 0; k <= size / 2; ++k) {
    const gain: number = AutoMovieGeometryMath.exp(filterRe[k]!);
    const phase: number = filterIm[k]!;
    const mirror: number = (size - k) % size;
    filterRe[k] = gain * AutoMovieGeometryMath.cos(phase);
    filterIm[k] = gain * AutoMovieGeometryMath.sin(phase);
    filterRe[mirror] = filterRe[k]!;
    filterIm[mirror] = k === mirror ? filterIm[k]! : -filterIm[k]!;
  }
  // End its answer with the ring, or its last whisper would wrap into the start of a part.
  fourier.inverse(filterRe, filterIm);
  filterRe.fill(0, RING + 1);
  filterIm.fill(0);
  fourier.forward(filterRe, filterIm);

  // Overlap-add. The filter is real, so two parts of the signal go through it as the
  // two parts of one complex signal.
  const answer: Float64Array = new Float64Array(samples.length + RING);
  const re: Float64Array = new Float64Array(size);
  const im: Float64Array = new Float64Array(size);
  for (let start: number = 0; start < samples.length; start += 2 * RING) {
    re.fill(0);
    im.fill(0);
    re.set(samples.subarray(start, start + RING));
    im.set(samples.subarray(start + RING, start + 2 * RING));
    fourier.forward(re, im);
    for (let k: number = 0; k < size; ++k) {
      const a: number = filterRe[k]!;
      const b: number = filterIm[k]!;
      const x: number = re[k]!;
      const y: number = im[k]!;
      re[k] = x * a - y * b;
      im[k] = x * b + y * a;
    }
    fourier.inverse(re, im);
    add(re, start);
    add(im, start + RING);
  }
  return answer;

  /** Add the answer of one part from its first sample on. */
  function add(part: Float64Array, from: number): void {
    const count: number = Math.min(size, answer.length - from);
    for (let n: number = 0; n < count; ++n)
      answer[from +
      n] = answer[from +
      n]! + part[n]!;
  }
}

/**
 * Zero-padded impulse-response ring tail in samples (`8192` samples: `170.7 ms`
 * at 48 kHz / `185.8 ms` at 44.1 kHz, giving `<= 5.86 Hz` FFT bin spacing and
 * spanning over 8 cycles of the lowest audible octave at ~47 Hz). Holds for
 * smooth octave-band attenuation curves across standard audio sample rates
 * (22.05-96 kHz); the returned array is truncated at `samples.length + RING`.
 */
const RING: number = 8192;

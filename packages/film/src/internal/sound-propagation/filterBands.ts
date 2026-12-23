import type { IFourier } from "../sound-spectrum/IFourier";
import { prepareFourier } from "../sound-spectrum/prepareFourier";
import { bandDecibels } from "./bandDecibels";

/**
 * Samples that the filter may ring on after the signal. The levels change
 * smoothly over the frequency, so the ring of the lowest octave has died away.
 */
const RING: number = 8192;

/**
 * Give each frequency of a signal the level that its bands declare.
 *
 * Air delays no band against another by an amount that is heard, so the filter
 * is the one of minimum phase: its answer starts with the signal and is as short
 * as its levels allow. Its spectrum comes from the levels alone. The cepstrum,
 * which is the inverse transform of the logarithm of the levels, has its second
 * half folded onto the first, and the exponential of its transform is the
 * filter.
 *
 * @reference Smith, "Spectral Audio Signal Processing", section "Minimum-Phase
 *   and Causal Cepstra",
 *   https://ccrma.stanford.edu/~jos/sasp/Minimum_Phase_Causal_Cepstra.html
 * @returns The filtered signal with the ring of the filter after it.
 */
export function filterBands(
  samples: Float64Array,
  bands: readonly { readonly hz: number; readonly gain: number }[],
  sampleRate: number,
): Float64Array {
  const fourier: IFourier = prepareFourier(samples.length + RING);
  const { size } = fourier;
  const level: (hz: number) => number = bandDecibels(bands);
  const filterRe: Float64Array = new Float64Array(size);
  const filterIm: Float64Array = new Float64Array(size);
  for (let k: number = 0; k <= size / 2; ++k) {
    const logarithm: number = (level((k * sampleRate) / size) * Math.LN10) / 20;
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
    const gain: number = Math.exp(filterRe[k]!);
    const a: number = gain * Math.cos(filterIm[k]!);
    const b: number = gain * Math.sin(filterIm[k]!);
    const x: number = re[k]!;
    const y: number = im[k]!;
    re[k] = x * a - y * b;
    im[k] = x * b + y * a;
  }
  fourier.inverse(re, im);
  return re.slice(0, samples.length + RING);
}

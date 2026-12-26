import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieSoundNodeFilter } from "@automovie/interface";

/**
 * Dimensionless Nyquist safety ceiling (`0.499` of `sampleRate`, strictly below
 * `0.5 * sampleRate`) keeping `omega < pi` and `sin(omega) > 0` so the
 * Bristow-Johnson biquad denominator `a0 = 1 + alpha` never degenerates across
 * all positive sample rates and `q > 0`.
 */
const NYQUIST_SAFETY_RATIO: number = 0.499;

/**
 * Filter samples in place by one section of second order in direct form 1. The
 * coefficients follow the frequency, and are computed again only when it moves.
 *
 * @reference Robert Bristow-Johnson, "Audio EQ Cookbook", W3C Group Note: LPF,
 * HPF and BPF with constant 0 dB peak gain, https://www.w3.org/TR/audio-eq-cookbook/
 */
export function filterSound(
  samples: Float64Array,
  filter: Pick<IAutoMovieSoundNodeFilter, "pass" | "q">,
  hz: (index: number) => number,
  sampleRate: number,
): Float64Array {
  const q: number = filter.q ?? Math.SQRT1_2;
  let corner: number = -1;
  let [b0, b1, b2, a1, a2]: [number, number, number, number, number] = [
    0, 0, 0, 0, 0,
  ];
  let [x1, x2, y1, y2]: [number, number, number, number] = [0, 0, 0, 0];
  for (let index: number = 0; index < samples.length; ++index) {
    const frequency: number = Math.min(
      hz(index),
      sampleRate * NYQUIST_SAFETY_RATIO,
    );
    if (frequency !== corner) {
      corner = frequency;
      const omega: number = (2 * Math.PI * frequency) / sampleRate;
      const cosine: number = AutoMovieGeometryMath.cos(omega);
      const alpha: number = AutoMovieGeometryMath.sin(omega) / (2 * q);
      const a0: number = 1 + alpha;
      const edge: number = filter.pass === "low" ? 1 - cosine : 1 + cosine;
      b0 = (filter.pass === "band" ? alpha : edge / 2) / a0;
      b1 =
        (filter.pass === "band" ? 0 : filter.pass === "low" ? edge : -edge) / a0;
      b2 = filter.pass === "band" ? -b0 : b0;
      a1 = (-2 * cosine) / a0;
      a2 = (1 - alpha) / a0;
    }
    const x0: number = samples[index]!;
    const y0: number = b0 * x0 + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = x0;
    y2 = y1;
    y1 = y0;
    samples[index] = y0;
  }
  return samples;
}

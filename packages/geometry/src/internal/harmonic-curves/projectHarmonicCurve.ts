import { harmonicWidth } from "./harmonicWidth";
import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";

/**
 * Least-squares Fourier coefficients of a closed curve sampled at uniform
 * phases `2*pi*i/n`, the discrete Fourier projection for `n > 2K`.
 */
export function projectHarmonicCurve(
  samples: readonly (readonly [number, number])[],
  order: number,
): number[] {
  const n: number = samples.length;
  if (!(order >= 0) || !Number.isInteger(order) || n <= 2 * order)
    throw new Error("Harmonic projection needs more samples than terms");

  const offset: number = harmonicWidth(order);
  const out: number[] = new Array<number>(2 * offset).fill(0);

  samples.forEach((p: readonly [number, number], i: number): void => {
    const t: number = (2 * Math.PI * i) / n;

    // Mean value: weight 1/n.
    out[0]! += p[0] / n;
    out[offset]! += p[1] / n;

    // Harmonics: weight 2/n, the inverse of the discrete norm n/2.
    for (let k: number = 1; k <= order; k++) {
      const c: number = (2 / n) * cosBinary64(k * t);
      const s: number = (2 / n) * sinBinary64(k * t);

      out[2 * k - 1]! += p[0] * c;
      out[2 * k]! += p[0] * s;
      out[offset + 2 * k - 1]! += p[1] * c;
      out[offset + 2 * k]! += p[1] * s;
    }
  });
  return out;
}

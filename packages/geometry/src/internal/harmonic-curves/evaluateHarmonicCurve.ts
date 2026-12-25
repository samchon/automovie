import { harmonicWidth } from "./harmonicWidth";
import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";

/**
 * Evaluate a closed Fourier-series curve and its phase derivative at phase t,
 * as `[x, z, dx/dt, dz/dt]`.
 */
export function evaluateHarmonicCurve(
  coefficients: readonly number[],
  order: number,
  t: number,
): [number, number, number, number] {
  // The z series starts right after the 2K+1 x coefficients.
  const offset: number = harmonicWidth(order);

  // Constant terms are the centroid; they have no phase derivative.
  let x: number = coefficients[0]!;
  let z: number = coefficients[offset]!;
  let dx: number = 0;
  let dz: number = 0;

  for (let k: number = 1; k <= order; k++) {
    const c: number = cosBinary64(k * t);
    const s: number = sinBinary64(k * t);

    const xc: number = coefficients[2 * k - 1]!;
    const xs: number = coefficients[2 * k]!;
    const zc: number = coefficients[offset + 2 * k - 1]!;
    const zs: number = coefficients[offset + 2 * k]!;

    x += xc * c + xs * s;
    z += zc * c + zs * s;

    // d/dt (a cos kt + b sin kt) = k (b cos kt - a sin kt)
    dx += k * (xs * c - xc * s);
    dz += k * (zs * c - zc * s);
  }
  return [x, z, dx, dz];
}

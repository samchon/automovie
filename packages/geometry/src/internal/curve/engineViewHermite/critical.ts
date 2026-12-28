import type { IAutoMovieViewHermite } from "../../../geometry/loft/IAutoMovieViewHermite";
import { rootsViewPolynomial } from "../../exact-polynomials/rootsViewPolynomial";

/** Isolated zero-slope parameters strictly inside each source span. */
export function critical(curve: IAutoMovieViewHermite.ICurve): number[] {
  const out: number[] = [];
  const coeffs = curve.coefficients;
  const xs = curve.xs;
  for (let i: number = 0; i < coeffs.length; ++i) {
    const c: readonly number[] = coeffs[i]!;
    let scale: number = 0;
    for (let j: number = 0; j < c.length; ++j) {
      const a: number = Math.abs(c[j]!);
      if (a > scale) scale = a;
    }
    if (scale === 0) continue;
    const derivative: number[] = new Array<number>(c.length);
    for (let j: number = 0; j < c.length; ++j)
      derivative[j] = (j + 1) * (c[j]! / scale);
    const x0: number = xs[i]!;
    const h: number = xs[i + 1]! - x0;
    const roots: number[] = rootsViewPolynomial(derivative);
    for (let r: number = 0; r < roots.length; ++r)
      out.push(x0 + roots[r]! * h);
  }
  return out;
}

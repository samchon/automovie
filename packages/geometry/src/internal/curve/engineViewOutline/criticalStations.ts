import type { IAutoMovieViewOutline } from "../../../geometry/loft/IAutoMovieViewOutline";
import { overflowsBinary64 } from "../../binary64/overflowsBinary64";
import { writeInteriorQuadraticRoots } from "../../cubic-piece/writeInteriorQuadraticRoots";
import { critical } from "../engineViewHermite/critical";
import { station } from "../engineViewParameter/station";

/**
 * Isolated interior zero-slope stations of source spans, with every named knot.
 *
 * Constant spans have no isolated roots. A span whose slope coefficients
 * overflow is solved at a smaller scale, which has the same roots. Source
 * parameters are inverted analytically.
 */
export function criticalStations(
  outline: IAutoMovieViewOutline.IOutline,
): number[] {
  const stations: number[] = outline.knots.map(({ station }) => station);
  if (outline.hermite !== undefined) {
    for (const x of critical(outline.hermite))
      stations.push(station(outline.parameter, x));
    return [...new Set(stations)].sort((a, b) => a - b);
  }
  const { xs, ys, curvatures } = outline.spline;
  const roots = new Float64Array(2);
  const p = outline.parameter;
  for (let i: number = 0; i + 1 < xs.length; i++) {
    const x0: number = xs[i]!;
    const h: number = xs[i + 1]! - x0;
    const c0: number = curvatures[i]!;
    const c1: number = curvatures[i + 1]!;
    const secant: number = (ys[i + 1]! - ys[i]!) / h;
    let a: number = (h * (c1 - c0)) / 2;
    let b: number = h * c0;
    let c: number = secant - (h * (2 * c0 + c1)) / 6;
    if (overflowsBinary64(a) || overflowsBinary64(b) || overflowsBinary64(c)) {
      // A positive scale keeps the roots. With finite curvatures and secant, a
      // quarter of them over max(h, 1) keeps every sum and product below overflow.
      const width: number = Math.min(h, 1);
      const q0: number = c0 / 4;
      const q1: number = c1 / 4;
      a = (width * (q1 - q0)) / 2;
      b = width * q0;
      c = secant / 4 / Math.max(h, 1) - (width * (2 * q0 + q1)) / 6;
    }
    const count: 0 | 1 | 2 = writeInteriorQuadraticRoots(a, b, c, roots);
    if (count === 0) continue;
    // Parameter getters can themselves inspect an outline.
    const first: number = roots[0]!;
    const second: number = count === 2 ? roots[1]! : 0;
    stations.push(station(p, x0 + first * h));
    if (count === 2) stations.push(station(p, x0 + second * h));
  }
  return [...new Set(stations)].sort((a: number, b: number): number => a - b);
}

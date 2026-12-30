import type { IAutoMovieViewOutline } from "../../../geometry/loft/IAutoMovieViewOutline";
import { writeInteriorQuadraticRoots } from "../../cubic-piece/writeInteriorQuadraticRoots";
import { critical as criticalViewHermite } from "../engineViewHermite/critical";
import { station as stationViewParameter } from "../engineViewParameter/station";

/**
 * Isolated interior zero-slope stations of source spans, with every named knot.
 *
 * Constant spans have no isolated roots. Source parameters are inverted
 * analytically.
 */
export function criticalStations(
  outline: IAutoMovieViewOutline.IOutline,
): number[] {
  const stations: number[] = outline.knots.map(({ station }) => station);
  if (outline.hermite !== undefined) {
    for (const x of criticalViewHermite(outline.hermite))
      stations.push(stationViewParameter(outline.parameter, x));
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
    const count: 0 | 1 | 2 = writeInteriorQuadraticRoots(
      (h * (c1 - c0)) / 2,
      h * c0,
      (ys[i + 1]! - ys[i]!) / h - (h * (2 * c0 + c1)) / 6,
      roots,
    );
    if (count === 0) continue;
    // Parameter getters can themselves inspect an outline.
    const first: number = roots[0]!;
    const second: number = count === 2 ? roots[1]! : 0;
    stations.push(stationViewParameter(p, x0 + first * h));
    if (count === 2) stations.push(stationViewParameter(p, x0 + second * h));
  }
  return [...new Set(stations)].sort((a: number, b: number): number => a - b);
}

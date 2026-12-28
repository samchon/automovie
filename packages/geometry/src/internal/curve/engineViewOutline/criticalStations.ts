import type { IAutoMovieViewOutline } from "../../../geometry/loft/IAutoMovieViewOutline";
import { writeInteriorQuadraticRoots } from "../../cubic-piece/writeInteriorQuadraticRoots";
import { critical as criticalViewHermite } from "../engineViewHermite/critical";
import { station as stationViewParameter } from "../engineViewParameter/station";

// Synchronous scratch for up to 2 scalar roots per span (no callbacks).
const ROOT_SCRATCH: Float64Array = new Float64Array(2);

/**
 * Isolated interior zero-slope stations of source spans, with every named knot.
 *
 * Constant spans have no isolated roots. Source parameters are inverted
 * analytically.
 */
export function criticalStations(
  outline: IAutoMovieViewOutline.IOutline,
): number[] {
  if (outline.hermite !== undefined)
    return criticalViewHermite(outline.hermite).map(
      (x: number): number =>
        stationViewParameter(outline.parameter, x),
    );
  const { xs, ys, curvatures } = outline.spline;
  const stations: number[] = [];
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
      ROOT_SCRATCH,
    );
    for (let r: number = 0; r < count; ++r)
      stations.push(stationViewParameter(p, x0 + ROOT_SCRATCH[r]! * h));
  }
  return [...new Set(stations)].sort((a: number, b: number): number => a - b);
}


import { interiorQuadraticRoots } from "../../polynomial-roots/interiorQuadraticRoots";
import { critical as criticalViewHermite } from "../engineViewHermite/critical";
import { station as stationViewParameter } from "../engineViewParameter/station";
import type { IAutoMovieViewOutline } from "../../../geometry/loft/IAutoMovieViewOutline";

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
  for (let i: number = 0; i + 1 < xs.length; i++) {
    const h: number = xs[i + 1]! - xs[i]!;
    const roots: number[] = interiorQuadraticRoots(
      (h * (curvatures[i + 1]! - curvatures[i]!)) / 2,
      h * curvatures[i]!,
      (ys[i + 1]! - ys[i]!) / h -
        (h * (2 * curvatures[i]! + curvatures[i + 1]!)) / 6,
    );
    for (const root of roots)
      stations.push(stationViewParameter(outline.parameter, xs[i]! + root * h));
  }
  return [...new Set(stations)].sort((a: number, b: number): number => a - b);
}

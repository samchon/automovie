import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieViewOutline } from "../../../geometry/loft/IAutoMovieViewOutline";
import { overflowsBinary64 } from "../../binary64/overflowsBinary64";
import { rootsViewPolynomial } from "../../exact-polynomials/rootsViewPolynomial";
import { rootsViewSinPolynomial } from "../../exact-polynomials/rootsViewSinPolynomial";
import { mapGeometryFailureReason } from "../../geometry-result/mapGeometryFailureReason";
import { refuseGeometry } from "../../geometry-result/refuseGeometry";
import { locateSpan } from "../../sorted-search/locateSpan";
import { at } from "../engineViewParameter/at";
import * as stationModule from "../engineViewParameter/station";
import { pushInteriorKnots } from "./pushInteriorKnots";

/**
 * Candidate support stations of `slope + valueScale * value` on a subdomain.
 */
export function supportStations(
  outline: IAutoMovieViewOutline.IOutline,
  slope: number,
  valueScale: number,
  domain: readonly [number, number],
): IAutoMovieResult<number[], IAutoMovieGeometryError, null> {
  if (
    domain.length !== 2 ||
    domain[0] >= domain[1] ||
    domain[0] < outline.domain[0] ||
    domain[1] > outline.domain[1]
  )
    return refuseGeometry("surface", "affine source support needs coefficients and an increasing closed domain within its source knots");
  const { xs, ys, curvatures }: IAutoMovieViewOutline.IOutline["spline"] =
    outline.spline;
  const result: number[] = [domain[0]];
  const adjacent: number = pushInteriorKnots(
    outline.knots, domain[0], domain[1], result,
  );
  result.push(domain[1]);
  // An affine function of station has no isolated interior extrema.
  if (valueScale === 0) return { success: true, value: result };
  const p: IAutoMovieViewOutline.IOutline["parameter"] = outline.parameter;
  const start: number = at(p, domain[0]);
  const end: number = at(p, domain[1]);
  const spanCount: number = xs.length - 1;
  // Prepared knots and parameters have the same order. Check the actual
  // interval as a mapped station can round to its right endpoint.
  const firstSpan: number =
    adjacent < spanCount && xs[adjacent]! <= start && start < xs[adjacent + 1]!
      ? adjacent
      : spanCount > 0
        ? locateSpan(xs, start)
        : 0;
  for (let i: number = firstSpan; i < spanCount; i++) {
    const x0: number = xs[i]!;
    if (x0 >= end) break;
    const x1: number = xs[i + 1]!;
    if (x1 <= start) continue;
    const h: number = x1 - x0;
    const lower: number = Math.max(0, (start - x0) / h);
    const upper: number = Math.min(1, (end - x0) / h);
    // Two close stations can share one parameter, and nothing lies between them.
    if (lower >= upper) continue;
    const c: readonly number[] | undefined = outline.hermite?.coefficients[i];
    let polynomial: number[];
    if (c === undefined) {
      const c0: number = curvatures[i]!;
      const c1: number = curvatures[i + 1]!;
      polynomial = [
        valueScale * ((ys[i + 1]! - ys[i]!) / h - (h * (2 * c0 + c1)) / 6),
        valueScale * (h * c0),
        valueScale * ((h * (c1 - c0)) / 2),
      ];
    } else {
      polynomial = new Array<number>(c.length);
      for (let k: number = 0; k < c.length; ++k)
        polynomial[k] = (valueScale * (k + 1) * c[k]!) / h;
    }
    if (p === undefined) polynomial[0] = polynomial[0]! + slope;
    else if (p.type === "root") {
      const factor: number = (p.end === "bottom" ? 2 : -2) * slope;
      polynomial[0] = polynomial[0]! + factor * x0;
      polynomial[1] = polynomial[1]! + factor * h;
    }
    // An overflowed coefficient would leave the root finders without candidates.
    if (polynomial.some(overflowsBinary64))
      return refuseGeometry("surface", `affine source support interval ${i} overflows a derivative coefficient`);
    if (p?.type === "angle") {
      const found: IAutoMovieResult<
        number[],
        IAutoMovieGeometryError,
        null
      > = rootsViewSinPolynomial(
        polynomial,
        x0,
        h,
        (slope * (p.top - p.bottom)) / 2,
        [lower, upper],
      );
      if (!found.success)
        return mapGeometryFailureReason(found, (reason) => `affine source support interval ${i}: ${reason}`);
      for (const t of found.value) {
        const station: number = stationModule.station(p, x0 + h * t);
        if (station > domain[0] && station < domain[1]) result.push(station);
      }
    } else {
      for (const t of rootsViewPolynomial(polynomial)) {
        if (t <= lower || t >= upper) continue;
        const station: number = stationModule.station(p, x0 + h * t);
        if (station > domain[0] && station < domain[1]) result.push(station);
      }
    }
  }
  return {
    success: true,
    value: [...new Set(result)].sort((a: number, b: number): number => a - b),
  };
}

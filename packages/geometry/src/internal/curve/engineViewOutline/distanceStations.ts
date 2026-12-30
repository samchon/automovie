import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieViewOutline } from "../../../geometry/loft/IAutoMovieViewOutline";
import { rootsViewPolynomial } from "../../exact-polynomials/rootsViewPolynomial";
import { refuseGeometry } from "../../geometry-result/refuseGeometry";
import { locateSpan } from "../../sorted-search/locateSpan";
import { at as atViewParameter } from "../engineViewParameter/at";
import { station as stationViewParameter } from "../engineViewParameter/station";
import { pushInteriorKnots } from "./pushInteriorKnots";

/** Candidate stations of least squared distance from the graph to a point. */
export function distanceStations(
  outline: IAutoMovieViewOutline.IOutline,
  targetStation: number,
  targetValue: number,
  domain: readonly [number, number],
): IAutoMovieResult<number[], IAutoMovieGeometryError, null> {
  if (
    domain.length !== 2 ||
    domain[0] > domain[1] ||
    domain[0] < outline.domain[0] ||
    domain[1] > outline.domain[1]
  )
    return refuseGeometry("surface", "source graph distance needs a target and closed domain within its source knots");
  if (outline.parameter?.type === "angle")
    return refuseGeometry("surface", "source graph distance supports only station/root parameters in a fixed orthonormal chart, not angle, moving-frame or general three-dimensional curves");
  if (domain[0] === domain[1]) return { success: true, value: [domain[0]] };
  const { xs, ys, curvatures }: IAutoMovieViewOutline.IOutline["spline"] =
    outline.spline;
  const result: number[] = [domain[0]];
  const adjacent: number = pushInteriorKnots(
    outline.knots, domain[0], domain[1], result,
  );
  result.push(domain[1]);
  const p: IAutoMovieViewOutline.IOutline["parameter"] = outline.parameter;
  const start: number = atViewParameter(p, domain[0]);
  const end: number = atViewParameter(p, domain[1]);
  const sign: number = p?.type === "root" && p.end === "top" ? -1 : 1;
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
    const station: number[] =
      p === undefined
        ? [x0 - targetStation, h]
        : [
            stationViewParameter(p, x0) - targetStation,
            sign * 2 * x0 * h,
            sign * h * h,
          ];
    const hermiteC = outline.hermite?.coefficients[i];
    const ordinate: number[] =
      hermiteC !== undefined
        ? [ys[i]! - targetValue, ...hermiteC]
        : [
            ys[i]! - targetValue,
            h *
              ((ys[i + 1]! - ys[i]!) / h -
                (h * (2 * curvatures[i]! + curvatures[i + 1]!)) / 6),
            (h * h * curvatures[i]!) / 2,
            (h * h * (curvatures[i + 1]! - curvatures[i]!)) / 6,
          ];

    // A common positive scale preserves distance stationarity while avoiding
    // overflow when the two coordinate polynomials are multiplied.
    let scale: number = 0;
    for (let k: number = 0; k < station.length; ++k) {
      const a: number = Math.abs(station[k]!);
      if (a > scale) scale = a;
    }
    for (let k: number = 0; k < ordinate.length; ++k) {
      const a: number = Math.abs(ordinate[k]!);
      if (a > scale) scale = a;
    }
    if (scale <= 0)
      return refuseGeometry("surface", `source graph distance interval ${i} has no representable displacement scale`);
    for (let k: number = 0; k < station.length; ++k) {
      const orig: number = station[k]!;
      const norm: number = orig / scale;
      if (norm === 0 && orig !== 0)
        return refuseGeometry("surface", `source graph distance interval ${i} loses a displacement coefficient under normalization`);
      station[k] = norm;
    }
    for (let k: number = 0; k < ordinate.length; ++k) {
      const orig: number = ordinate[k]!;
      const norm: number = orig / scale;
      if (norm === 0 && orig !== 0)
        return refuseGeometry("surface", `source graph distance interval ${i} loses a displacement coefficient under normalization`);
      ordinate[k] = norm;
    }
    const maxLen: number =
      station.length > ordinate.length ? station.length : ordinate.length;
    const polynomial: number[] = new Array<number>(2 * (maxLen - 1)).fill(0);
    for (let r: number = 0; r < 2; ++r) {
      const row: number[] = r === 0 ? station : ordinate;
      for (let a: number = 0; a < row.length; a++) {
        const ra: number = row[a]!;
        for (let b: number = 1; b < row.length; b++) {
          const rb: number = row[b]!;
          const product: number = ra * b * rb;
          if (product === 0 && ra !== 0 && rb !== 0)
            return refuseGeometry("surface", `source graph distance interval ${i} loses a derivative product under multiplication`);
          // Reject overflow before a later term can combine opposite infinities.
          const coefficient: number = polynomial[a + b - 1]! + product;
          if (Math.abs(coefficient) === Infinity)
            return refuseGeometry("surface", `source graph distance interval ${i} overflows a derivative coefficient`);
          polynomial[a + b - 1] = coefficient;
        }
      }
    }
    const lower: number = Math.max(0, (start - x0) / h);
    const upper: number = Math.min(1, (end - x0) / h);
    for (const t of rootsViewPolynomial(polynomial)) {
      if (t <= lower || t >= upper) continue;
      const s: number = stationViewParameter(p, x0 + h * t);
      if (s > domain[0] && s < domain[1]) result.push(s);
    }
  }
  return {
    success: true,
    value: [...new Set(result)].sort((a: number, b: number): number => a - b),
  };
}

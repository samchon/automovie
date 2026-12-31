import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieViewOutline } from "../../../geometry/loft/IAutoMovieViewOutline";
import { rootsViewPolynomial } from "../../exact-polynomials/rootsViewPolynomial";
import { rootsViewSinPolynomial } from "../../exact-polynomials/rootsViewSinPolynomial";
import { mapGeometryFailureReason } from "../../geometry-result/mapGeometryFailureReason";
import { refuseGeometry } from "../../geometry-result/refuseGeometry";
import { locateSpan } from "../../sorted-search/locateSpan";
import { at } from "../engineViewParameter/at";
import * as stationModule from "../engineViewParameter/station";
import { pushInteriorKnots } from "./pushInteriorKnots";
import { spanCoefficients } from "./spanCoefficients";

/**
 * Candidate stations of least squared distance from the graph to a point.
 *
 * Over an angle `x` the station is `m - r cos x`, with `m` as the middle of the poles and `r` as
 * half their distance. Its share of the slope of half the squared distance to a station `s` is
 * `(m - s) r sin x - r^2 / 2 sin 2x`.
 */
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
  if (domain[0] === domain[1]) return { success: true, value: [domain[0]] };
  const { xs, ys }: IAutoMovieViewOutline.IOutline["spline"] = outline.spline;
  const result: number[] = [domain[0]];
  const adjacent: number = pushInteriorKnots(
    outline.knots, domain[0], domain[1], result,
  );
  result.push(domain[1]);
  const p: IAutoMovieViewOutline.IOutline["parameter"] = outline.parameter;
  const start: number = at(p, domain[0]);
  const end: number = at(p, domain[1]);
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
    const lower: number = Math.max(0, (start - x0) / h);
    const upper: number = Math.min(1, (end - x0) / h);
    // Two close stations can share one parameter, and nothing lies between them.
    if (lower >= upper) continue;
    // Over an angle this holds the middle and the radius, which are no polynomial of the parameter.
    const station: number[] =
      p === undefined
        ? [x0 - targetStation, h]
        : p.type === "angle"
          ? [
              (p.bottom - targetStation) / 2 + (p.top - targetStation) / 2,
              (p.top - p.bottom) / 2,
            ]
          : [
              stationModule.station(p, x0) - targetStation,
              sign * 2 * x0 * h,
              sign * h * h,
            ];
    const ordinate: number[] = [ys[i]! - targetValue, ...spanCoefficients(outline, i)];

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
    for (let r: number = p?.type === "angle" ? 1 : 0; r < 2; ++r) {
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
    let roots: readonly number[];
    if (p?.type === "angle") {
      const middle: number = station[0]!;
      const radius: number = station[1]!;
      const amplitude: number = h * radius * middle;
      const second: number = (-h * radius * radius) / 2;
      if ((amplitude === 0 && middle !== 0) || second === 0)
        return refuseGeometry("surface", `source graph distance interval ${i} loses a derivative product under multiplication`);
      const found: IAutoMovieResult<
        number[],
        IAutoMovieGeometryError,
        null
      > = rootsViewSinPolynomial(
        polynomial, x0, h, amplitude, [lower, upper], second,
      );
      if (!found.success)
        return mapGeometryFailureReason(found, (reason) => `source graph distance interval ${i}: ${reason}`);
      roots = found.value;
    } else roots = rootsViewPolynomial(polynomial);
    for (const t of roots) {
      if (t <= lower || t >= upper) continue;
      const s: number = stationModule.station(p, x0 + h * t);
      if (s > domain[0] && s < domain[1]) result.push(s);
    }
  }
  return {
    success: true,
    value: [...new Set(result)].sort((a: number, b: number): number => a - b),
  };
}

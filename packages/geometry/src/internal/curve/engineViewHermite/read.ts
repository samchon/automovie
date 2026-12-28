import type { IAutoMovieViewHermite } from "../../../geometry/loft/IAutoMovieViewHermite";
import { locateSpan } from "../../sorted-search/locateSpan";

/** Read the value and both parameter derivatives from one source span. */
export function read(
  curve: IAutoMovieViewHermite.ICurve,
  x: number,
): [number, number, number];
export function read(
  curve: IAutoMovieViewHermite.ICurve,
  x: number,
  third: true,
): [number, number, number, number];
export function read(
  curve: IAutoMovieViewHermite.ICurve,
  x: number,
  third: boolean = false,
): [number, number, number, number?] {
  const xs = curve.xs;
  const last: number = xs.length - 1;
  if (last < 1)
    throw new RangeError("A Hermite curve requires at least one span");
  const xFirst: number = xs[0]!;
  if (x < xFirst) {
    const slope: number = curve.first[0]!;
    const value: number = curve.ys[0]! + (x - xFirst) * slope;
    return third ? [value, slope, 0, 0] : [value, slope, 0];
  }
  if (x === xFirst && !third)
    return [curve.ys[0]!, curve.first[0]!, curve.second[0]!];
  const xLast: number = xs[last]!;
  if (x > xLast) {
    const slope: number = curve.first[last]!;
    const value: number = curve.ys[last]! + (x - xLast) * slope;
    return third ? [value, slope, 0, 0] : [value, slope, 0];
  }
  if (x === xLast && !third)
    return [curve.ys[last]!, curve.first[last]!, curve.second[last]!];
  const k: number =
    x === xFirst ? 0 : x === xLast ? last - 1 : locateSpan(xs, x);
  const i: number = x === xLast ? last : k;
  const knot: boolean = x === xs[i]!;
  if (knot && !third) return [curve.ys[i]!, curve.first[i]!, curve.second[i]!];
  const xk: number = xs[k]!;
  const h: number = xs[k + 1]! - xk;
  const t: number = (x - xk) / h;
  const c: readonly number[] = curve.coefficients[k]!;
  const result: [number, number, number, number?] = knot
    ? [curve.ys[i]!, curve.first[i]!, curve.second[i]!]
    : [
        curve.ys[k]! +
          t * (c[0]! + t * (c[1]! + t * (c[2]! + t * (c[3]! + t * c[4]!)))),
        (c[0]! +
          t * (2 * c[1]! + t * (3 * c[2]! + t * (4 * c[3]! + t * 5 * c[4]!)))) /
          h,
        (2 * c[1]! + t * (6 * c[2]! + t * (12 * c[3]! + t * 20 * c[4]!))) / h / h,
      ];
  if (third)
    result[3] = (6 * c[2]! + t * (24 * c[3]! + t * 60 * c[4]!)) / h / h / h;
  return result;
}

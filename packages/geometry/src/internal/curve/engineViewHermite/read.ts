
import { locateSpan } from "../../sorted-search/locateSpan";
import type { IAutoMovieViewHermite } from "../../../geometry/loft/IAutoMovieViewHermite";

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
  const last: number = curve.xs.length - 1;
  if (last < 1)
    throw new RangeError("A Hermite curve requires at least one span");
  if (x < curve.xs[0]! || x > curve.xs[last]!) {
    const i: number = x < curve.xs[0]! ? 0 : last;
    const slope: number = curve.first[i]!;
    const value: number = curve.ys[i]! + (x - curve.xs[i]!) * slope;
    return third ? [value, slope, 0, 0] : [value, slope, 0];
  }
  const k: number = locateSpan(curve.xs, x);
  const i: number = x === curve.xs[last]! ? last : k;
  const knot: boolean = x === curve.xs[i]!;
  if (knot && !third) return [curve.ys[i]!, curve.first[i]!, curve.second[i]!];
  const h: number = curve.xs[k + 1]! - curve.xs[k]!;
  const t: number = (x - curve.xs[k]!) / h;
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

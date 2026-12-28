import type { IAutoMovieViewHermite } from "../../../geometry/loft/IAutoMovieViewHermite";
import { locateSpan } from "../../sorted-search/locateSpan";

/** First and second derivatives in the selected source parameter. */
export function derivative(
  curve: IAutoMovieViewHermite.ICurve,
  x: number,
): [number, number] {
  const xs = curve.xs;
  const last: number = xs.length - 1;
  const xFirst: number = xs[0]!;
  if (x < xFirst) return [curve.first[0]!, 0];
  if (x === xFirst) return [curve.first[0]!, curve.second[0]!];
  const xLast: number = xs[last]!;
  if (x > xLast) return [curve.first[last]!, 0];
  if (x === xLast) return [curve.first[last]!, curve.second[last]!];
  const k: number = locateSpan(xs, x);
  const xk: number = xs[k]!;
  if (x === xk) return [curve.first[k]!, curve.second[k]!];
  const h: number = xs[k + 1]! - xk;
  const t: number = (x - xk) / h;
  const c: readonly number[] = curve.coefficients[k]!;
  return [
    (c[0]! +
      t * (2 * c[1]! + t * (3 * c[2]! + t * (4 * c[3]! + t * 5 * c[4]!)))) /
      h,
    (2 * c[1]! + t * (6 * c[2]! + t * (12 * c[3]! + t * 20 * c[4]!))) / h / h,
  ];
}

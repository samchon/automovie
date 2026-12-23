
import { locateSpan } from "../../sorted-search/locateSpan";
import type { IAutoMovieViewHermite } from "../../../geometry/loft/IAutoMovieViewHermite";

/**
 * Read the scalar value.
 *
 * Beyond the knot span, the endpoint tangent extends it.
 */
export function value(
  curve: IAutoMovieViewHermite.ICurve,
  x: number,
): number {
  const last: number = curve.xs.length - 1;
  if (x <= curve.xs[0]!)
    return curve.ys[0]! + (x - curve.xs[0]!) * curve.first[0]!;
  if (x >= curve.xs[last]!)
    return curve.ys[last]! + (x - curve.xs[last]!) * curve.first[last]!;
  const k: number = locateSpan(curve.xs, x);
  if (x === curve.xs[k]!) return curve.ys[k]!;
  const t: number = (x - curve.xs[k]!) / (curve.xs[k + 1]! - curve.xs[k]!);
  const c: readonly number[] = curve.coefficients[k]!;
  return (
    curve.ys[k]! +
    t * (c[0]! + t * (c[1]! + t * (c[2]! + t * (c[3]! + t * c[4]!))))
  );
}

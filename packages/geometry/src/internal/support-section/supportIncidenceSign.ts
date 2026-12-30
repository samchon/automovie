import { binary64SumProductsSign } from "../binary64/binary64SumProductsSign";

/** Exact homogeneous determinant sign of three oriented support lines. */
export function supportIncidenceSign(
  [a, b]: readonly [number, number],
  [c, d]: readonly [number, number],
  [e, f]: readonly [number, number],
  u: number,
  v: number,
  w: number,
): number {
  return binary64SumProductsSign([
    [a, d, w], [b, v, e], [u, c, f],
    [-u, d, e], [-b, c, w], [-a, v, f],
  ])!;
}

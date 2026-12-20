import { AutoMovieGeometryMath } from "@automovie/geometry";
/**
 * Cubic Hermite from `a` to `b` with end derivatives `ta`, `tb` at unit
 * parameter u: the G1 column a web or strip draws between two pieces when
 * each end derivative is a copied `lambda T`.
 */
export function humanSeamHermite(
  a: readonly number[],
  ta: readonly number[],
  b: readonly number[],
  tb: readonly number[],
  u: number,
): number[] {
  const h00: number = 2 * AutoMovieGeometryMath.pow(u, 3) - 3 * u ** 2 + 1;
  const h10: number = AutoMovieGeometryMath.pow(u, 3) - 2 * u ** 2 + u;
  const h01: number = -2 * AutoMovieGeometryMath.pow(u, 3) + 3 * u ** 2;
  const h11: number = AutoMovieGeometryMath.pow(u, 3) - u ** 2;
  return a.map(
    (_: number, k: number): number =>
      h00 * a[k]! + h10 * ta[k]! + h01 * b[k]! + h11 * tb[k]!,
  );
}

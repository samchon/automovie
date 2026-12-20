import { AutoMovieGeometryBinary64Operations } from "../../operations/AutoMovieGeometryBinary64Operations";
const binary64SumProductsSign = AutoMovieGeometryBinary64Operations.binary64SumProductsSign;

/**
 * Prepare the exact sign of the determinant form after the two Gram block adjugates. For
 * equal vectors this is twice D(Ta); otherwise it is the circle's mixed
 * coefficient. Expansion uses original binary64 factors, without rounding Ta.
 */
export function prepareBilinearSwivelRankSign(
  cross: number,
): (
  a: readonly [number, number, number, number],
  b: readonly [number, number, number, number],
) => -1 | 0 | 1 | undefined {
  return (
    a: readonly [number, number, number, number],
    b: readonly [number, number, number, number],
  ): -1 | 0 | 1 | undefined => {
    const terms: number[][] = [
      [a[0], b[3]],
      [a[3], b[0]],
      [-a[1], b[2]],
      [-a[2], b[1]],
      [cross, cross, a[0], b[3]],
      [cross, cross, a[3], b[0]],
      [-cross, cross, a[1], b[2]],
      [-cross, cross, a[2], b[1]],
    ];
    for (let index: number = 0; index < 4; index++)
      terms.push([2, cross, a[index]!, b[index]!]);
    return binary64SumProductsSign(terms);
  };
}

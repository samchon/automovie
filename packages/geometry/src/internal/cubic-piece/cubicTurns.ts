import { interiorQuadraticRoots } from "../polynomial-roots/interiorQuadraticRoots";

/**
 * Where a cubic turns back strictly between `from` and `to`, rising: none, one or
 * two places. A constant cubic has none.
 */
export function cubicTurns(
  coefficients: Float64Array,
  offset: number,
  from: number,
  to: number,
): number[] {
  const length: number = to - from;
  if (!(length > 0)) return [];
  const c1: number = coefficients[offset + 1]!;
  const c2: number = coefficients[offset + 2]!;
  const c3: number = coefficients[offset + 3]!;
  // The rate in shares of the span, so that the roots are asked for in (0, 1).
  return interiorQuadraticRoots(
    3 * c3 * length * length,
    (2 * c2 + 6 * c3 * from) * length,
    (3 * c3 * from + 2 * c2) * from + c1,
  )
    .sort((x: number, y: number): number => x - y)
    .map((share: number): number => from + share * length);
}

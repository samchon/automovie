import { AutoMovieCoreMath } from "../../math/algebra/AutoMovieCoreMath";
import type { IRange } from "./IRange";

/** Evaluate both endpoints and all interior stationary points. */
export function polynomialRange(
  coefficients: readonly number[],
): IRange | null {
  const derivative: number[] = coefficients
    .slice(1)
    .map((value: number, index: number): number => (index + 1) * value);
  // Prepared coefficients and their derivative can overflow.
  if (
    Math.abs(coefficients[0]!) === Infinity ||
    derivative.some((value: number): boolean => Math.abs(value) === Infinity)
  )
    return null;
  const times: readonly number[] = [
    0,
    1,
    ...AutoMovieCoreMath.polynomialUnitRoots(derivative),
  ];
  let minimum: number = Infinity;
  let maximum: number = -Infinity;
  for (const t of times) {
    const value: number = coefficients.reduceRight(
      (accumulator: number, coefficient: number): number =>
        accumulator * t + coefficient,
      0,
    );
    if (Math.abs(value) === Infinity) return null;
    minimum = Math.min(minimum, value);
    maximum = Math.max(maximum, value);
  }
  return { minimum, maximum };
}

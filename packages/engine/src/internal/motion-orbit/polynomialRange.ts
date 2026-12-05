import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";

import type { IRange } from "./IRange";

/** Evaluate both endpoints and all interior stationary points. */
export function polynomialRange(coefficients: readonly number[]): IRange | null {
  const derivative: number[] = coefficients
    .slice(1)
    .map((value: number, index: number): number => (index + 1) * value);
  if (!Number.isFinite(coefficients[0]) || !derivative.every(Number.isFinite))
    return null;
  const times: readonly number[] = [
    0,
    1,
    ...AutoMovieEngineMath.polynomialUnitRoots(derivative),
  ];
  let minimum: number = Infinity;
  let maximum: number = -Infinity;
  for (const t of times) {
    const value: number = coefficients.reduceRight(
      (accumulator: number, coefficient: number): number =>
        accumulator * t + coefficient,
      0,
    );
    if (!Number.isFinite(value)) return null;
    minimum = Math.min(minimum, value);
    maximum = Math.max(maximum, value);
  }
  return { minimum, maximum };
}

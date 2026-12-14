import type { IAutoMovieRationalBernsteinScalar64 } from "@automovie/interface";

/**
 * Construct a control-positive rational transition with the supplied endpoint
 * values and slopes.
 */
export function preparePositiveBernsteinTransition(
  a: number,
  b: number,
  da: number,
  db: number,
): IAutoMovieRationalBernsteinScalar64 {
  if (a <= 0 || b <= 0)
    throw new Error("Positive transition endpoints required");
  const p: number = da > 0 ? 2 * a : da < 0 ? a / 2 : a,
    q: number = db > 0 ? b / 2 : db < 0 ? 2 * b : b;
  const weights: number[] = [
    1,
    da ? da / (3 * (p - a)) : 1,
    db ? db / (3 * (b - q)) : 1,
    1,
  ];
  return {
    numerator: [a, p, q, b].map(
      (v: number, i: number): number => v * weights[i]!,
    ),
    denominator: weights,
  };
}

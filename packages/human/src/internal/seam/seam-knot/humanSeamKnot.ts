import type { IAutoMovieHumanSeamKnot } from "@automovie/interface";

/**
 * Curve jet at a knot from its three control points.
 *
 * @param before Control point `P-`.
 * @param at Control point `P0`.
 * @param after Control point `P+`.
 * @param h Knot spacing in the derivative's parameter.
 */
export function humanSeamKnot(
  before: readonly number[],
  at: readonly number[],
  after: readonly number[],
  h: number,
): IAutoMovieHumanSeamKnot.Jet {
  return [
    at.map(
      (v: number, k: number): number => (before[k]! + 4 * v + after[k]!) / 6,
    ),
    at.map(
      (_: number, k: number): number => (after[k]! - before[k]!) / (2 * h),
    ),
    at.map(
      (v: number, k: number): number =>
        (before[k]! - 2 * v + after[k]!) / (h * h),
    ),
  ];
}

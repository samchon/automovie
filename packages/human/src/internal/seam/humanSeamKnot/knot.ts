import type { IAutoMovieHumanSeamKnot } from "@automovie/interface";

export function knot(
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

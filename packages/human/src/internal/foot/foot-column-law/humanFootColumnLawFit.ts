import { AutoMovieEngineMath } from "@automovie/engine";
import type { IAutoMovieHumanFootColumnLaw } from "@automovie/interface";

/**
 * The least-squares quadratic of values over heights, read at any height;
 * a line through two knots and a constant through one.
 *
 * @param heights The knots' heights.
 * @param values The knots' values at those heights.
 * @returns The law at a height.
 */
export function humanFootColumnLawFit(
  heights: readonly number[],
  values: readonly number[],
): IAutoMovieHumanFootColumnLaw.FitResult {
  const n: number = heights.length;
  const mean: number =
    heights.reduce((s: number, h: number): number => s + h, 0) / n;
  const level: number =
    values.reduce((s: number, v: number): number => s + v, 0) / n;
  if (n === 1) return (): number => level;

  // Normal equations about the mean height, which keeps them well
  // conditioned: the moments s_k of the heights and t_k of the values.
  const s: number[] = [0, 0, 0, 0, 0];
  const t: number[] = [0, 0, 0];
  heights.forEach((h: number, i: number): void => {
    const x: number = h - mean;
    for (let k: number = 0; k <= 4; k++) s[k]! += AutoMovieEngineMath.pow(x, k);
    for (let k: number = 0; k <= 2; k++) t[k]! += values[i]! * AutoMovieEngineMath.pow(x, k);
  });
  const slope: number = s[2]! > 0 ? t[1]! / s[2]! : 0;
  const det: number =
    s[0]! * (s[2]! * s[4]! - s[3]! * s[3]!) -
    s[1]! * (s[1]! * s[4]! - s[3]! * s[2]!) +
    s[2]! * (s[1]! * s[3]! - s[2]! * s[2]!);
  if (n === 2 || Math.abs(det) <= SINGULAR * s[0]! * s[2]! * s[4]!)
    return (h: number): number => level + slope * (h - mean);

  // Cramer's rule for the three coefficients.
  const c0: number =
    (t[0]! * (s[2]! * s[4]! - s[3]! * s[3]!) -
      s[1]! * (t[1]! * s[4]! - s[3]! * t[2]!) +
      s[2]! * (t[1]! * s[3]! - s[2]! * t[2]!)) /
    det;
  const c1: number =
    (s[0]! * (t[1]! * s[4]! - s[3]! * t[2]!) -
      t[0]! * (s[1]! * s[4]! - s[3]! * s[2]!) +
      s[2]! * (s[1]! * t[2]! - t[1]! * s[2]!)) /
    det;
  const c2: number =
    (s[0]! * (s[2]! * t[2]! - t[1]! * s[3]!) -
      s[1]! * (s[1]! * t[2]! - t[1]! * s[2]!) +
      t[0]! * (s[1]! * s[3]! - s[2]! * s[2]!)) /
    det;

  return (h: number): number => {
    const x: number = h - mean;

    return c0 + c1 * x + c2 * x * x;
  };
}

/**
 * Relative size of the normal equations' determinant below which the knots'
 * heights hold no curvature (all but two coincide), and the law is their line.
 */
const SINGULAR: number = 1e-9;

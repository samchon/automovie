import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { listCurveKnots } from "../mass-movement/listCurveKnots";

/**
 * List both ends of a time and, between them, the knots of some curves and other seconds,
 * each exact value once so every consecutive pair lies inside a single piece of every curve.
 */
export function cutSeconds(
  curves: readonly (IAutoMovieStagedCurve | null)[],
  { start, end }: IAutoMovieMotionInterval,
  others: readonly number[],
): number[] {
  if (end <= start) return [start, end];
  const inside: number[] = [];
  for (let i: number = 0; i < curves.length; ++i) {
    const curve: IAutoMovieStagedCurve | null = curves[i]!;
    if (curve === null) continue;
    const knots: readonly number[] = listCurveKnots(curve, start, end, false);
    for (let j: number = 0; j < knots.length; ++j) {
      const second: number = knots[j]!;
      if (second > start && second < end) inside.push(second);
    }
  }
  for (let i: number = 0; i < others.length; ++i) {
    const second: number = others[i]!;
    if (second > start && second < end) inside.push(second);
  }
  inside.sort((a: number, b: number): number => a - b);
  const out: number[] = [start];
  for (let i: number = 0; i < inside.length; ++i) {
    const second: number = inside[i]!;
    if (i === 0 || second !== inside[i - 1]) out.push(second);
  }
  out.push(end);
  return out;
}

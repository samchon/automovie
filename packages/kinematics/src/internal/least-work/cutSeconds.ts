import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { distinctSeconds } from "../curve-writing/distinctSeconds";
import { listCurveKnots } from "../mass-movement/listCurveKnots";

/**
 * List both ends of a time and, between them, the knots of some curves and other seconds,
 * each instant once with declared boundaries and explicit seconds taking precedence over
 * calculated curve knots.
 */
export function cutSeconds(
  curves: readonly (IAutoMovieStagedCurve | null)[],
  { start, end }: IAutoMovieMotionInterval,
  others: readonly number[],
): number[] {
  if (end <= start) return [start, end];
  const candidates: number[] = [start, end];
  for (let i: number = 0; i < others.length; ++i) {
    const second: number = others[i]!;
    if (second > start && second < end) candidates.push(second);
  }
  for (let i: number = 0; i < curves.length; ++i) {
    const curve: IAutoMovieStagedCurve | null = curves[i]!;
    if (curve === null) continue;
    const knots: readonly number[] = listCurveKnots(curve, start, end, false);
    for (let j: number = 0; j < knots.length; ++j) {
      const second: number = knots[j]!;
      if (second > start && second < end) candidates.push(second);
    }
  }
  return distinctSeconds(candidates);
}

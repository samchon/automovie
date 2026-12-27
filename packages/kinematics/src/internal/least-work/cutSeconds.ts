import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { listCurveKnots } from "../mass-movement/listCurveKnots";

/** List both ends of a time and, between them, the knots of some curves and other seconds, each once. */
export function cutSeconds(
  curves: readonly (IAutoMovieStagedCurve | null)[],
  { start, end }: IAutoMovieMotionInterval,
  others: readonly number[],
): number[] {
  const inside: number[] = [...curves.flatMap((curve) => (curve === null ? [] : listCurveKnots(curve, start, end, false))), ...others]
    .filter((second: number): boolean => second > start && second < end)
    .sort((a: number, b: number): number => a - b);
  return [
    start,
    ...inside.filter((second: number, index: number): boolean => second !== inside[index - 1]),
    end,
  ];
}

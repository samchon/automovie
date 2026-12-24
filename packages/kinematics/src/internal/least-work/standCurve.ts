import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { knotCurve } from "./knotCurve";

/**
 * Write a value that stays as a curve of one piece. In a time without length the piece
 * reaches a second beyond it.
 */
export function standCurve(
  kind: IAutoMovieStagedCurve["kind"],
  values: ArrayLike<number>,
  { start, end }: IAutoMovieMotionInterval,
): IAutoMovieStagedCurve {
  const value: number[] = Array.from(values);
  const rate: number[] = value.map((): number => 0);
  return knotCurve(kind, [
    { second: start, value, rate },
    { second: end > start ? end : start + 1, value, rate },
  ]);
}

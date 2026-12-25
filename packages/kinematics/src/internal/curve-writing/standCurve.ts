import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { lineCurve } from "./lineCurve";

/**
 * Write numbers that stay. In a time without length the piece reaches a second beyond it,
 * as every curve needs one piece.
 */
export function standCurve(
  kind: IAutoMovieStagedCurve["kind"],
  values: ArrayLike<number>,
  { start, end }: IAutoMovieMotionInterval,
): IAutoMovieStagedCurve {
  return lineCurve(kind, start, end > start ? end : start + 1, values, values);
}

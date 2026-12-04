import { foldRootSearch } from "./foldRootSearch";
import {
  type IAutoMovieRootSearchEvaluation,
  type IAutoMovieRootSearchLimit,
  type IAutoMovieRootSearchSuccess,
} from "@automovie/interface";

/**
 * The same root search as {@link bracketedRoot} for a function that may have
 * no reading at an argument. Valid readings take identical steps; the search
 * stops at the first argument whose reading is null.
 *
 * @param f The function, null where it has no reading.
 * @param low One end of the bracket.
 * @param high The other end.
 * @param tolerance The bracket width at which the search stops, in the
 *   argument's unit; positive.
 * @param limit The most evaluations after the two ends'.
 * @returns The root as {@link bracketedRoot} returns it, or an `evaluation`
 *   refusal naming the unread argument, or a `limit` refusal with the
 *   last evaluated argument and the remaining bracket.
 * @throws If the two read ends share a sign or the tolerance is not positive.
 */
export function bracketedRootSearch(
  f: (x: number) => number | null,
  low: number,
  high: number,
  tolerance: number,
  limit: number = 64,
):
  | IAutoMovieRootSearchSuccess
  | IAutoMovieRootSearchEvaluation
  | IAutoMovieRootSearchLimit {
  return foldRootSearch<null>(
    (x: number): readonly [number | null, null] => [f(x), null],
    null,
    low,
    high,
    tolerance,
    limit,
  ).search;
}

import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreMath,
} from "@automovie/core";

/**
 * The least value in a range at which a monotone condition stops holding: the
 * low end when it never holds, the high end when it always does, and between
 * them the engine's bracketed bisection (`AutoMovieCoreMath.bracketedBisection`,
 * the one owner of a yes-or-no boundary) to the film's refinement
 * (`AutoMovieCoreFilmTolerance.REFINEMENT`, a millimetre), the finest a
 * position is refined to.
 */
export function halve(
  low: number,
  high: number,
  short: (value: number) => boolean,
): number {
  if (!short(low)) return low;
  if (short(high)) return high;
  return AutoMovieCoreMath.bracketedBisection(
    short,
    low,
    high,
    AutoMovieCoreFilmTolerance.REFINEMENT,
  );
}

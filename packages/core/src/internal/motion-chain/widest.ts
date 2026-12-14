import type { IAutoMovieAngleRange } from "@automovie/interface";

/**
 * A range's angle farthest from zero, degrees; zero for none.
 */
export function widest(range: IAutoMovieAngleRange | null): number {
  return range === null
    ? 0
    : Math.max(Math.abs(range.min), Math.abs(range.max));
}

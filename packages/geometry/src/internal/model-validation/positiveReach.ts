import { IAutoMovieAngleRange } from "@automovie/interface";

/**
 * How far an axis may turn in its positive direction; `0` when immobile.
 */
export function positiveReach(range: IAutoMovieAngleRange | null): number {
  return Math.max(0, range?.max ?? 0);
}

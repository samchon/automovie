import { IAutoMovieAngleRange } from "@automovie/interface";

/**
 * How far an axis may turn in its negative direction; `0` when immobile.
 */
export function negativeReach(range: IAutoMovieAngleRange | null): number {
  return Math.max(0, -(range?.min ?? 0));
}

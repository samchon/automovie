import type { IAutoMovieAngleRange } from "@automovie/interface";

/*
 * Whether an admitted axis interval has nonzero freedom, preserving null
 * immobility.
 */
export function mobile(range: IAutoMovieAngleRange | null): boolean {
  return range !== null && range.max > range.min;
}

import type {
  IAutoMovieAngleRange,
  IAutoMovieJointLimitRange,
} from "@automovie/interface";

/*
 * Copy an ordered interval; either end may be infinite.
 */
export function articulatedRange(
  raw: IAutoMovieJointLimitRange,
): IAutoMovieAngleRange {
  if (raw.min > raw.max)
    throw new RangeError("Articulated limits need ordered endpoints");
  return { min: raw.min, max: raw.max };
}

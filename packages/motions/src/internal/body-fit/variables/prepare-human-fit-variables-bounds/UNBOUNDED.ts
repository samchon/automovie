import type { IAutoMovieAngleRange } from "@automovie/interface";

/**
 * One private read-only interval for root variables; joint intervals remain
 * the current table's own records.
 */
export const UNBOUNDED: Readonly<IAutoMovieAngleRange> = {
  min: -Infinity,
  max: Infinity,
};

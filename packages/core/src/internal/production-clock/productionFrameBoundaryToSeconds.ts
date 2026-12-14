import type {
  IAutoMovieProductionFrameBoundaryToSeconds,
  IAutoMovieProductionFrameRate,
} from "@automovie/interface";

import { canonicalProductionFrameRate } from "./canonicalProductionFrameRate";

/**
 * Map a film-frame boundary to binary64 seconds.
 *
 * Equivalent rates yield identical bits. The division rounds the exact ratio
 * while the frame times the reduced denominator is a safe integer. A negative
 * frame and an invalid rate throw.
 */
export function productionFrameBoundaryToSeconds(
  props: IAutoMovieProductionFrameBoundaryToSeconds.IProps,
): number {
  if (props.frame < 0)
    throw new Error(
      `Production frame boundary ${props.frame} must be a nonnegative safe integer.`,
    );
  const rate: IAutoMovieProductionFrameRate = canonicalProductionFrameRate(
    props.frameRate,
  );
  return (props.frame * rate.denominator) / rate.numerator;
}

import type {
  IAutoMovieProductionFrameRate,
  IAutoMovieResolveProductionFrameRate,
} from "@automovie/interface";

import { canonicalProductionFrameRate } from "./canonicalProductionFrameRate";

/**
 * Resolve the exact ratio carried by a production frame rate.
 *
 * With an exact rate, `fps` must equal its quotient as a double. Without one,
 * `fps` must be a positive whole rate.
 */
export function resolveProductionFrameRate(
  props: IAutoMovieResolveProductionFrameRate.IProps,
): IAutoMovieProductionFrameRate {
  const rate: IAutoMovieProductionFrameRate = canonicalProductionFrameRate(
    props.frameRate ?? props.fps,
  );
  if (
    props.frameRate !== undefined &&
    props.fps !== rate.numerator / rate.denominator
  )
    throw new Error(
      `Production fps ${props.fps} does not equal its exact ${rate.numerator}/${rate.denominator} frame-rate identity.`,
    );
  return rate;
}

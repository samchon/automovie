import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanVariation,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanVariationStrike } from "../../seeded-variation/humanVariationStrike";
import { motionHumanVariation } from "../../seeded-variation/motionHumanVariation";

/**
 * Draw where a strike lands within its region for this occurrence.
 *
 * Aimed-movement endpoint spread follows Fitts (1954) and Meyer et al. (1988),
 * sampled deterministically from the compiler's RNG stream.
 */
export function varyStrike(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanVariation.IStrikeDraw,
): IAutoMovieResult<IAutoMovieMotionHumanVariation.ITangent, IAutoMovieMotionError, null> {
  const source: ReturnType<typeof motionHumanVariation> = motionHumanVariation(
    context,
    props.manner,
  );
  return source.success
    ? { ...source, value: humanVariationStrike(source.value, props.key, props) }
    : source;
}

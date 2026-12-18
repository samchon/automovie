import type { AutoMovieCoreMotionCycle } from "@automovie/core";

import type { AutoMovieMotionCrab } from "../../../primitives/legged/invertebrate/AutoMovieMotionCrab";
import type { IStrideResult } from "../invertebrate-motion/IStrideResult";
import { prepareStride } from "../invertebrate-motion/prepareStride";

/**
 * Time a metachronal stepping wave from the hind pair to the front.
 *
 * @see {@link AutoMovieCoreMotionCycle.metachronal} for the gait table.
 * @see {@link AutoMovieCoreMotionCycle.prepareFromTime} for time bounds.
 */
export function metachronal(
  props: AutoMovieMotionCrab.IMetachronal,
): IStrideResult {
  const { pairs, duty, lag, opposition, ...clock }: AutoMovieMotionCrab.IMetachronal = props;
  return prepareStride(clock, { pairs, duty, lag, opposition });
}

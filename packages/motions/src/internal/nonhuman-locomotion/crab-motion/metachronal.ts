import { AutoMovieEngineMotionCycle } from "@automovie/engine";

import type { AutoMovieMotionCrab } from "../../../legged/AutoMovieMotionCrab";

/**
 * Time a metachronal stepping wave from the hind pair to the front.
 *
 * @throws {Error} If frequency is nonpositive or end does not follow start.
 * @see {@link AutoMovieEngineMotionCycle.metachronal} for the gait table.
 * @see {@link AutoMovieEngineMotionCycle.prepareFromTime} for time bounds.
 */
export function metachronal(props: AutoMovieMotionCrab.IMetachronal): AutoMovieMotionCrab.IResult {
  const { pairs, duty, lag, opposition, ...clock }: AutoMovieMotionCrab.IMetachronal = props;
  const footfalls: ReturnType<typeof AutoMovieEngineMotionCycle.metachronal> =
    AutoMovieEngineMotionCycle.metachronal({ pairs, duty, lag, opposition });
  if (!footfalls.success) return footfalls;
  return {
    success: true,
    value: AutoMovieEngineMotionCycle.prepareFromTime({
      ...clock,
      name: "stride",
      footfalls: footfalls.value,
    }),
  };
}

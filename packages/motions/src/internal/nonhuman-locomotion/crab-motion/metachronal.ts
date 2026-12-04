import { AutoMovieEngineMotionCycle } from "@automovie/engine";
import type { AutoMovieMotionCrab } from "../../../legged/AutoMovieMotionCrab";

/**
 * Time a metachronal stepping wave from the hind pair to the front.
 *
 * Give duty above zero and below one. Each pair ahead lands `lag` turns
 * later. The right foot in each pair follows the left by `opposition` turns,
 * defaulting to half a stride. Both offsets are in [0, 1). Read
 * `footfalls(t)` for touchdown and stance shares in front-to-back order,
 * left then right. Read `when(turns)` to place those cues on the film clock.
 * Clock phase holds outside the authored window.
 *
 * World-space side-stepping needs `AutoMovieMotionLegged.move` to accept
 * four distinct pairs and preserve the carapace heading across the course.
 *
 * @param props The walking pairs, footfall offsets and constant-frequency clock.
 * @returns The `stride` clock or the gait kernel's refusal and correction.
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

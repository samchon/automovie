import type { IAutoMovieMotionInfluence } from "@automovie/interface";
import { AutoMovieEngineMotionSampling } from "../../../motion/AutoMovieEngineMotionSampling";

/**
 * Prepare an influence's weight: 0 outside its window, the peak between the
 * ramps, and minimum-jerk on each ramp (Flash and Hogan 1985), so the weight
 * and its first two derivatives are continuous wherever a ramp has length.
 *
 * @param influence The influence.
 * @returns The reader of the seconds since the action's start: the weight, in
 *   [0, `peak`].
 */
export function prepareWeight(
  influence: IAutoMovieMotionInfluence,
): (t: number) => number {
  const jerk: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const { rise, fall, peak }: IAutoMovieMotionInfluence = influence;
  const start: number = influence.start;
  const end: number = influence.end;
  return (t: number): number => {
    if (!(start <= t && t < end)) return 0;
    const rising: number = rise > 0 ? jerk.share((t - start) / rise) : 1;
    const falling: number = fall > 0 ? jerk.share((end - t) / fall) : 1;
    return peak * Math.min(rising, falling);
  };
}

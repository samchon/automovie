import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { bodiesOfFrame } from "./bodiesOfFrame";

/**
 * Cut an interval to the seconds at which every body exists that some frames are read from, or
 * answer `null` when there are none.
 */
export function lifeOfFrames(
  staging: IAutoMovieResolvedStaging,
  seconds: Float64Array,
  frames: readonly IAutoMovieResolvedFrame[],
  interval: IAutoMovieMotionInterval,
): IAutoMovieMotionInterval | null {
  const bodies: readonly number[] = frames.flatMap(bodiesOfFrame);
  const start: number = Math.max(
    interval.start,
    ...bodies.map((body) => seconds[staging.bodies[body]!.from]!),
  );
  const end: number = Math.min(
    interval.end,
    ...bodies.map((body) => seconds[staging.bodies[body]!.to]!),
  );
  return start <= end ? { start, end } : null;
}

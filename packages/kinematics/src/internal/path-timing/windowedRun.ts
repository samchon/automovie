import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import { DURATION_CLOSENESS } from "./DURATION_CLOSENESS";
import type { ITimingPieces } from "./ITimingPieces";
import type { ITimingReach } from "./ITimingReach";
import type { ITimingRun } from "./ITimingRun";
import type { ITimingStretch } from "./ITimingStretch";
import type { ITimingTrack } from "./ITimingTrack";
import { averagePieces } from "./averagePieces";
import { limitedSpans } from "./limitedSpans";
import { refuseLongTime } from "./refuseLongTime";
import { refusePath } from "./refusePath";
import { sayLimit } from "./sayLimit";
import { scaleSeconds } from "./scaleSeconds";
import { worstReach } from "./worstReach";

/**
 * Every duration of a course that is averaged over one window.
 *
 * A longer course is a mix of the fastest and the slowest one. Its mean is tested against
 * all limits when it is drawn, and one that exceeds a limit is drawn and told.
 *
 * @param core The course before it is averaged, between both half windows.
 */
export function windowedRun(
  along: readonly AutoMovieKinematicsPathTiming.ITrack[],
  tracks: readonly ITimingTrack[],
  stretch: ITimingStretch,
  core: ITimingRun,
  window: number,
): ITimingRun {
  const least: number = core.least + window;
  const most: number | null = core.most === null ? null : core.most + window;
  return {
    least,
    proven: 0,
    free: least,
    most,
    tight: core.tight,
    draw: (
      duration: number,
    ): IAutoMovieStagingResult<ITimingPieces, ITimingPieces | null> => {
      const course: IAutoMovieStagingResult<ITimingPieces, ITimingPieces | null> = core.draw(Math.max(core.least, duration - window));
      if (!course.success) return course;
      const mean: Pick<ITimingPieces, "times" | "coefficients"> = averagePieces(course.value, stretch, window);
      const pieces: ITimingPieces = { ...mean, limited: limitedSpans(mean, tracks) };
      const reach: ITimingReach | null = worstReach(pieces, tracks);
      if (reach !== null && scaleSeconds(reach) > 1 + DURATION_CLOSENESS)
        return { ...refusePath({
          kind: "undecided",
          value: duration,
          expected: `A duration near ${Number(least.toPrecision(6))} s, or one for which a course within all limits is found`,
          reason: `The course that was found for ${Number(duration.toPrecision(6))} s exceeds ${sayLimit(along, reach.track, reach.by)} by a factor of ${Number(reach.ratio.toPrecision(6))}.`,
          fix: "State a shorter time, or lower speeds at the ends.",
        }), value: pieces };
      return { success: true, value: pieces };
    },
    refuse: (duration: number): IAutoMovieStagingResult<never> => refuseLongTime(duration, most ?? Infinity),
  };
}

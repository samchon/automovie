import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import { DURATION_CLOSENESS } from "./DURATION_CLOSENESS";
import type { IJerkCourse } from "./IJerkCourse";
import type { IStraightLimits } from "./IStraightLimits";
import type { ITimingPieces } from "./ITimingPieces";
import type { ITimingRun } from "./ITimingRun";
import type { ITimingStretch } from "./ITimingStretch";
import { fastJerkCourse } from "./fastJerkCourse";
import { jerkRamp } from "./jerkRamp";
import { longJerkSegments } from "./longJerkSegments";
import { refuseEndSpeed } from "./refuseEndSpeed";
import { refuseLongTime } from "./refuseLongTime";
import { refusePath } from "./refusePath";
import { refuseShortWay } from "./refuseShortWay";
import { refuseStill } from "./refuseStill";
import { sayLimit } from "./sayLimit";
import { scaleSeconds } from "./scaleSeconds";
import { segmentPieces } from "./segmentPieces";
import { slowLimits } from "./slowLimits";

/**
 * The fastest pace under constant limits with a greatest change of acceleration.
 *
 * Every longer duration has a course too. With a speed at an end it may exceed a limit, which is
 * told beside it.
 *
 * @param stated The limits. They are raised by the closeness of a duration where the way is
 *   too short by less than that.
 * @param paint Writes a course as pieces of the way's own parameter.
 */
export function jerkRun(
  along: readonly AutoMovieKinematicsPathTiming.ITrack[],
  stated: IStraightLimits,
  stretch: ITimingStretch,
  paint: (
    pieces: ITimingPieces,
  ) => IAutoMovieStagingResult<ITimingPieces>,
  tolerance: number = 1e-6,
): IAutoMovieStagingResult<ITimingRun> {
  const { from, to, start, end }: ITimingStretch = stretch;
  const greatest: number = Math.max(start, end);
  if (greatest > stated.speed * (1 +
    DURATION_CLOSENESS))
    return refuseEndSpeed(along, stated, stretch);
  const direct = fastJerkCourse(stated, stretch, tolerance);
  const limits: IStraightLimits = direct === null
    ? slowLimits(stated, 1 / (1 + DURATION_CLOSENESS), greatest)
    : stated;
  const fastest: IJerkCourse | null = direct ?? fastJerkCourse(limits, stretch, tolerance);
  if (fastest === null)
    return refuseShortWay(along, { track: limits.jerkTrack, by: "jerk" }, jerkRamp(start, end, limits).way / (to - from));
  if (fastest.seconds === Infinity)
    return refuseStill(`${sayLimit(along, limits.jerkTrack, "jerk")} and the other limits hold the way where it is.`);
  return {
    success: true,
    value: {
      least: fastest.seconds,
      proven: fastest.seconds,
      free: fastest.seconds,
      most: null,
      tight: { track: limits.jerkTrack, by: "jerk" },
      draw: (duration: number): ReturnType<ITimingRun["draw"]> => {
        if (duration <= fastest.seconds)
          return paint(segmentPieces(from, start, fastest.segments));
        const { segments, beyond }: longJerkSegments.ICourse = longJerkSegments(limits, stretch, fastest, duration);
        const painted: IAutoMovieStagingResult<ITimingPieces> = paint(segmentPieces(from, start, segments));
        if (
          !painted.success || beyond === null || scaleSeconds(beyond) <= 1 + DURATION_CLOSENESS
        )
          return painted;
        return { ...refusePath({
          kind: "missed",
          value: duration,
          expected: "Seconds in which the speed changes between both ends within the limits",
          reason: `In ${Number(duration.toPrecision(6))} s the way between the speeds at its ends exceeds ${sayLimit(along, beyond.track, beyond.by)} by a factor of ${Number(beyond.ratio.toPrecision(6))}. Its least time is ${Number(fastest.seconds.toPrecision(6))} s.`,
          fix: "State other seconds, other speeds at the ends or a greater limit.",
        }), value: painted.value };
      },
      refuse: (duration: number): IAutoMovieStagingResult<never> =>
        refuseLongTime(duration, Infinity),
    },
  };
}

import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import { DURATION_CLOSENESS } from "./DURATION_CLOSENESS";
import type { IJerkCourse } from "./IJerkCourse";
import type { IJerkDips } from "./IJerkDips";
import type { IStraightLimits } from "./IStraightLimits";
import type { ITimingPieces } from "./ITimingPieces";
import type { ITimingRun } from "./ITimingRun";
import type { ITimingStretch } from "./ITimingStretch";
import { fastJerkCourse } from "./fastJerkCourse";
import { jerkDips } from "./jerkDips";
import { jerkRamp } from "./jerkRamp";
import { longJerkCourse } from "./longJerkCourse";
import { refuseEndSpeed } from "./refuseEndSpeed";
import { refuseLongTime } from "./refuseLongTime";
import { refusePath } from "./refusePath";
import { refuseShortWay } from "./refuseShortWay";
import { refuseStill } from "./refuseStill";
import { sayLimit } from "./sayLimit";
import { segmentPieces } from "./segmentPieces";
import { slowLimits } from "./slowLimits";

/**
 * The fastest pace under constant limits with a greatest change of acceleration.
 *
 * Between two speeds above 0 some durations may have no course: the one that keeps moving
 * is over before, and the one that nearly stops takes longer. They are told with the
 * seconds at both sides.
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
    pieces: Pick<ITimingPieces, "times" | "coefficients">,
  ) => IAutoMovieStagingResult<ITimingPieces>,
): IAutoMovieStagingResult<ITimingRun> {
  const { from, to, start, end }: ITimingStretch = stretch;
  const greatest: number = Math.max(start, end);
  if (greatest > stated.speed * (1 +
    DURATION_CLOSENESS))
    return refuseEndSpeed(along, stated, stretch);
  const limits: IStraightLimits = fastJerkCourse(stated, stretch) === null
    ? slowLimits(stated, 1 / (1 + DURATION_CLOSENESS), greatest)
    : stated;
  const fastest: IJerkCourse | null = fastJerkCourse(limits, stretch);
  if (fastest === null)
    return refuseShortWay(along, { track: limits.jerkTrack, by: "jerk" }, jerkRamp(start, end, limits).way / (to - from));
  if (fastest.seconds === Infinity)
    return refuseStill(`${sayLimit(along, limits.jerkTrack, "jerk")} and the other limits hold the way where it is.`);
  const dips: IJerkDips | null = Math.min(start, end) > 0
    ? jerkDips(limits, stretch)
    : null;
  const most: number | null = dips === null || dips.until === Infinity || dips.lower !== null
    ? null
    : dips.until;
  return {
    success: true,
    value: {
      least: fastest.seconds,
      proven: fastest.seconds,
      free: fastest.seconds,
      most,
      tight: { track: limits.jerkTrack, by: "jerk" },
      draw: (duration: number): IAutoMovieStagingResult<ITimingPieces> => {
        const course: IJerkCourse | null = duration <= fastest.seconds
          ? fastest
          : longJerkCourse(limits, stretch, dips, duration);
        if (course === null) {
          const [before, after]: readonly number[] = [dips?.until ?? 0, dips?.again ?? 0].map(
            (second: number): number => Number(second.toPrecision(6)),
          );
          return refusePath({
            kind: "missed",
            value: duration,
            expected: `At most ${before} s or at least ${after} s`,
            reason: `Between the speeds at its ends the way takes at most ${before} s without nearly stopping, and at least ${after} s when it does. ${Number(duration.toPrecision(6))} s lie between both.`,
            fix: `State ${after} s or more, ${before} s or less, or other speeds at the ends.`,
          });
        }
        return paint(segmentPieces(from, start, course.segments));
      },
      refuse: (duration: number): IAutoMovieStagingResult<never> =>
        refuseLongTime(duration, most ?? Infinity),
    },
  };
}

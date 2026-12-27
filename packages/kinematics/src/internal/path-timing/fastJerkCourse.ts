import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IJerkCourse } from "./IJerkCourse";
import type { IStraightLimits } from "./IStraightLimits";
import type { ITimingStretch } from "./ITimingStretch";
import { ROOT_CLOSENESS } from "./ROOT_CLOSENESS";
import { SPEED_ROUNDING } from "./SPEED_ROUNDING";
import { jerkCourse } from "./jerkCourse";
import { jerkRamp } from "./jerkRamp";

/**
 * The fastest course under constant limits, or `null` when the stretch is too short to
 * change the speed from the begin to the end.
 *
 * Above both speeds at the ends the two ramps go further the higher the speed between them
 * is. So the greatest speed is that of the limit, or the one at which the ramps alone fill
 * the stretch. A ramp that gains `d` goes further than `d` to 3/2 over the root of the
 * limit of its change, which bounds the search.
 *
 * @reference [Ruckig](https://github.com/pantor/ruckig): jerk-limited acceleration, cruise, and braking timing profile.
 */
export function fastJerkCourse(
  limits: IStraightLimits,
  stretch: ITimingStretch,
): IJerkCourse | null {
  const { from, to, start, end }: ITimingStretch = stretch;
  const length: number = to - from;
  if (jerkRamp(start, end, limits).way > length * (1 +
    SPEED_ROUNDING))
    return null;
  const greatest: number = Math.max(start, end);
  const highest: number = Math.max(
    greatest,
    Math.min(
      limits.speed,
      // Even instantaneous changes in acceleration cannot exceed the
      // constant-acceleration speed over this distance. This keeps the
      // search interval local when the jerk limit is very large.
      Math.sqrt(start * start + 2 * limits.gain * length),
      Math.sqrt(end * end + 2 * limits.braking * length),
      greatest + AutoMovieGeometryMath.pow((length * length) * limits.jerk, 1 / 3),
    ),
  );
  const full = jerkCourse(limits, stretch, highest);
  if (full.way <= length) return full;
  return jerkCourse(limits, stretch, AutoMovieGeometryMath.bracketedBisection(
    (speed: number): boolean => jerkCourse(limits, stretch, speed).way <= length,
    greatest, highest, highest * ROOT_CLOSENESS, "lower",
  ));
}

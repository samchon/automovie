import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IJerkCourse } from "./IJerkCourse";
import type { IStraightLimits } from "./IStraightLimits";
import type { ITimingStretch } from "./ITimingStretch";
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
 * @reference Ruckig 14c9814f, src/ruckig/position_third_step1.cpp, `time_all_vel`, `time_acc0_acc1`, `time_all_single_step`: gain to one speed, that speed, and loss of it. Departure: the speed between the ramps by bisection of the way they go, with unequal gain and braking, and without a way back.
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
      greatest + AutoMovieGeometryMath.pow(length ** 2 * limits.jerk, 1 / 3),
    ),
  );
  if (jerkCourse(limits, stretch, highest).way <= length)
    return jerkCourse(limits, stretch, highest);
  return jerkCourse(limits, stretch, AutoMovieGeometryMath.bracketedBisection(
    (speed: number): boolean => jerkCourse(limits, stretch, speed).way <= length,
    greatest, highest, highest * SPEED_TOLERANCE, "lower",
  ));
}

/** Width to which the greatest speed is found, a share of it. */
const SPEED_TOLERANCE = 1e-16;

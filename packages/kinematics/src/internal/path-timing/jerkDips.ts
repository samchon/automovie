import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IJerkDips } from "./IJerkDips";
import type { IStraightLimits } from "./IStraightLimits";
import type { ITimingStretch } from "./ITimingStretch";
import { jerkCourse } from "./jerkCourse";

/**
 * Tell to which speeds below those of both ends a course may fall between them.
 *
 * The way of the two ramps bends downward over the speed between them. So the speeds at
 * which they go too far, if there are any, lie in one stretch, and the durations of its
 * two sides bound the ones that no course has.
 */
export function jerkDips(
  limits: IStraightLimits,
  stretch: ITimingStretch,
): IJerkDips {
  const { from, to, start, end }: ITimingStretch = stretch;
  const length: number = to - from;
  const top: number = Math.min(start, end);
  const wayAt = (speed: number): number => jerkCourse(
    limits,
    stretch,
    speed,
  ).way;
  const secondsAt = (speed: number): number => jerkCourse(
    limits,
    stretch,
    speed,
  ).seconds;
  const deepest = AutoMovieGeometryMath.bracketedMinimum(
    (speed: number): number => -wayAt(speed),
    0,
    top,
    top * DEEPEST_TOLERANCE,
  );
  const stops: boolean = wayAt(0) < length;
  if (-deepest.value <= length && stops)
    return { upper: 0, until: Infinity, lower: null, again: Infinity };
  const fits = (speed: number): boolean => wayAt(speed) <= length;
  const middle: number = -deepest.value <= length ? 0 : deepest.at;
  const upper: number = AutoMovieGeometryMath.bracketedBisection(
    fits,
    top,
    middle,
    top * SIDE_TOLERANCE,
    "lower",
  );
  if (!stops)
    return { upper, until: secondsAt(upper), lower: null, again: Infinity };
  const lower: number = AutoMovieGeometryMath.bracketedBisection(
    fits,
    0,
    middle,
    top * SIDE_TOLERANCE,
    "lower",
  );
  return { upper, until: secondsAt(upper), lower, again: secondsAt(lower) };
}

/** Width to which the speed of the longest ramps is found, a share of the lower end's. Their way changes by its square. */
const DEEPEST_TOLERANCE = 1e-4;

/** Width to which the speeds at both sides of a gap are found, a share of the lower end's. */
const SIDE_TOLERANCE = 1e-15;

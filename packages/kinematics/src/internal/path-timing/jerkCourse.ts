import type { IJerkCourse } from "./IJerkCourse";
import type { IStraightLimits } from "./IStraightLimits";
import type { ITimingStretch } from "./ITimingStretch";
import { jerkRamp } from "./jerkRamp";

/**
 * A course with one stated speed between the speeds at both ends.
 *
 * It exists when its two ramps go no further than the stretch. What is left of the way is
 * gone at the stated speed, which takes for ever at 0.
 */
export function jerkCourse(
  limits: IStraightLimits,
  { from, to, start, end }: ITimingStretch,
  speed: number,
): IJerkCourse {
  const first: IJerkCourse = jerkRamp(start, speed, limits);
  const last: IJerkCourse = jerkRamp(speed, end, limits);
  const way: number = first.way + last.way;
  const left: number = Math.max(0, to - from - way);
  const even: number = left === 0 ? 0 : left / speed;
  return {
    seconds: first.seconds + even + last.seconds,
    way,
    segments: [
      ...first.segments,
      { seconds: even, acceleration: 0, jerk: 0 },
      ...last.segments,
    ],
  };
}

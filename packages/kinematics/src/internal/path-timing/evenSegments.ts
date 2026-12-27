import type { ITimingSegment } from "./ITimingSegment";
import type { ITimingStretch } from "./ITimingStretch";

/**
 * A ramp from the speed at the begin to one constant speed, and a ramp to the speed at the
 * end.
 *
 * Each ramp has two parts of constant change of acceleration, so the acceleration does
 * not jump. The way and the time fix the speed between them.
 *
 * @param ramp Seconds of each ramp, above 0 and at most half of the duration.
 */
export function evenSegments(
  { from, to, start, end }: ITimingStretch,
  ramp: number,
  duration: number,
): readonly ITimingSegment[] {
  const speed: number = (to -
    from -
    (ramp *
    (start +
    end)) / 2) /
    (duration -
    ramp);
  const first: number = (4 * (speed - start)) / (ramp * ramp);
  const last: number = (4 * (end - speed)) / (ramp * ramp);
  const half: number = ramp / 2;
  return [
    { seconds: half, acceleration: 0, jerk: first },
    { seconds: half, acceleration: first * half, jerk: -first },
    { seconds: duration - 2 * ramp, acceleration: 0, jerk: 0 },
    { seconds: half, acceleration: 0, jerk: last },
    { seconds: half, acceleration: last * half, jerk: -last },
  ];
}

import type { ITimingPieces } from "./ITimingPieces";
import type { ITimingStretch } from "./ITimingStretch";
import { segmentPieces } from "./segmentPieces";

/**
 * A ramp from the speed at the begin to one constant speed, and a ramp to the speed at the
 * end.
 *
 * Each ramp has two pieces of constant change of acceleration, so the acceleration does
 * not jump. The way and the time fix the speed between them.
 *
 * @param ramp Seconds of each ramp, above 0 and at most half of the duration.
 */
export function evenPieces(
  { from, to, start, end }: ITimingStretch,
  ramp: number,
  duration: number,
): Pick<ITimingPieces, "times" | "coefficients"> {
  const speed: number = (to -
    from -
    (ramp *
    (start +
    end)) / 2) /
    (duration -
    ramp);
  const first: number = (4 * (speed - start)) / ramp ** 2;
  const last: number = (4 * (end - speed)) / ramp ** 2;
  const half: number = ramp / 2;
  return segmentPieces(from, start, [
    { seconds: half, acceleration: 0, jerk: first },
    { seconds: half, acceleration: first * half, jerk: -first },
    { seconds: duration - 2 * ramp, acceleration: 0, jerk: 0 },
    { seconds: half, acceleration: 0, jerk: last },
    { seconds: half, acceleration: last * half, jerk: -last },
  ]);
}

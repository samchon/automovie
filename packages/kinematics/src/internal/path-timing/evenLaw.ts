import type { IAutoMovieStagingPaceEven, IAutoMovieStagingResult } from "@automovie/interface";

import type { ITimingLaw } from "./ITimingLaw";
import type { ITimingPieces } from "./ITimingPieces";
import type { ITimingStretch } from "./ITimingStretch";
import { SPEED_ROUNDING } from "./SPEED_ROUNDING";
import { refusePath } from "./refusePath";
import { segmentPieces } from "./segmentPieces";

/**
 * One constant speed with a ramp at each end.
 *
 * Each ramp has two pieces of constant change of acceleration, so the acceleration does
 * not jump. The way and the time fix the speed between them. Without a ramp the speed
 * is that of both ends, and so is the time.
 */
export function evenLaw(
  { ramp }: IAutoMovieStagingPaceEven,
  { from, to, start, end }: ITimingStretch,
): IAutoMovieStagingResult<ITimingLaw> {
  const length: number = to - from;
  const agrees: boolean = start > 0 && Math.abs(start - end) <= SPEED_ROUNDING * start;
  if (ramp === 0 && !agrees)
    return refusePath({
      kind: "conflict",
      value: 0,
      expected: "A ramp above 0 seconds, or one speed at both ends that is already there",
      reason: "An even pace without a ramp has one speed from begin to end, and the speeds at the two ends differ or are 0.",
      fix: "State the seconds of the ramp.",
    });
  const ramped: number = length - (ramp * (start + end)) / 2;
  if (ramped < 0)
    return refusePath({
      kind: "missed",
      value: ramp,
      expected: `A ramp of at most ${Number(((2 * length) / (start + end)).toPrecision(6))} s`,
      reason: `The two ramps of ${ramp} s alone go further than the way with the speeds at its ends.`,
      fix: "State a shorter ramp or lower speeds at the ends.",
    });
  const fixed: number | null = ramp === 0 ? length / start : null;
  return {
    success: true,
    value: {
      least: fixed ?? 2 * ramp,
      most: fixed,
      scales: false,
      draw: (duration: number): Pick<ITimingPieces, "times" | "coefficients"> => {
        if (ramp === 0) return { times: [0, duration], coefficients: [from, length / duration, 0, 0] };
        const speed: number = ramped / (duration - ramp);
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
      },
      refuse: (duration: number): IAutoMovieStagingResult<never> =>
        refusePath({
          kind: "missed",
          value: duration,
          expected: `${Number((fixed ?? 0).toPrecision(6))} s, the time of the speed that is there`,
          reason: `Without a ramp the speed stays that of both ends, and the way takes ${Number((fixed ?? 0).toPrecision(6))} s. ${Number(duration.toPrecision(6))} s are asked for.`,
          fix: "State the seconds of the ramp, or leave out the time.",
        }),
    },
  };
}

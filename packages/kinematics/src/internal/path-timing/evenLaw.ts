import type {
  AutoMovieResolvedNumbers,
  IAutoMovieStagingPaceEven,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { DURATION_CLOSENESS } from "./DURATION_CLOSENESS";
import type { ITimingLaw } from "./ITimingLaw";
import type { ITimingPieces } from "./ITimingPieces";
import type { ITimingStretch } from "./ITimingStretch";
import { evenPieces } from "./evenPieces";
import { forwardPieces } from "./forwardPieces";
import { refusePath } from "./refusePath";

/**
 * One constant speed with a ramp at each end.
 *
 * The way and the time fix the speed between them. Without a ramp the speed is that of
 * both ends, and so is the time. In a time that leaves no room for the stated ramps they
 * get as long as there is room.
 */
export function evenLaw(
  { ramp }: AutoMovieResolvedNumbers<IAutoMovieStagingPaceEven>,
  stretch: ITimingStretch,
  tolerance: number,
): IAutoMovieStagingResult<ITimingLaw> {
  const { from, to, start, end }: ITimingStretch = stretch;
  const length: number = to - from;
  const agrees: boolean = start > 0 &&
    Math.abs(start - end) <= DURATION_CLOSENESS * start;
  if (ramp === 0 && !agrees)
    return refusePath({
      kind: "conflict",
      value: 0,
      expected: "A ramp above 0 seconds, or one speed at both ends that is already there",
      reason: "An even pace without a ramp has one speed from begin to end, and the speeds at the two ends differ or are 0.",
      fix: "State the seconds of the ramp.",
    });
  if (length < (ramp * (start + end)) / 2)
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
      ...(ramp > 0 && agrees && length / start >= 2 * ramp ? { steady: length / start } : {}),
      scales: false,
      draw: (
        duration: number,
      ): ITimingPieces => {
        // Use the stated seconds for the constant speed whenever the two
        // times agree under the same test that admits the way.
        if (
          fixed !== null && duration >= fixed - tolerance && duration <= fixed + tolerance
        )
          return { times: [0, duration], coefficients: [from, length / duration, 0, 0] };
        return ramp === 0 || duration < 2 * ramp
          ? forwardPieces(stretch, duration)
          : evenPieces(stretch, ramp, duration);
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

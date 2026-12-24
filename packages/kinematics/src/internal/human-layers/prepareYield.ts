import { AutoMovieGeometryMotionSampling as Sampling } from "@automovie/geometry";
import type { IAutoMovieMotionInterval } from "@automovie/interface";

/**
 * Prepare how much of an unrest is there while an action claims its part: 0
 * over every claimed span, and 1 again half a second away from them.
 *
 * @param claims The claimed spans in any order. They may overlap.
 */
export function prepareYield(claims: readonly IAutoMovieMotionInterval[]): {
  readonly times: readonly number[];
  at(second: number): number;
} {
  const spans: IAutoMovieMotionInterval[] = [];
  for (const { start, end } of [...claims].sort((a, b) => a.start - b.start)) {
    const last: IAutoMovieMotionInterval | undefined = spans.at(-1);
    if (last && start <= last.end)
      spans[spans.length -
      1] = { start: last.start, end: Math.max(last.end, end) };
    else spans.push({ start, end });
  }
  const { share } = Sampling.prepareMinimumJerk();
  return {
    times: spans.flatMap(({ start, end }) => [start - RAMP, start, end, end + RAMP]),
    at: (second) => {
      // Two spans less than two ramps apart hold the return back together.
      let present: number = 1;
      for (const { start, end } of spans) {
        if (start - RAMP > second) break;
        if (second < end + RAMP)
          present *= second < start ? share((start - second) / RAMP) : share((second - end) / RAMP);
      }
      return present;
    },
  };
}

/** Seconds over which unrest dies down before a movement and returns after it. Authored. */
const RAMP: number = 0.5;

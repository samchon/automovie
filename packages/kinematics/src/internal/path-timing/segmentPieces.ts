import type { ITimingPieces } from "./ITimingPieces";
import type { ITimingSegment } from "./ITimingSegment";

/** Join segments from a place and a speed. A segment without time is left out. */
export function segmentPieces(
  from: number,
  start: number,
  segments: readonly ITimingSegment[],
): Pick<ITimingPieces, "times" | "coefficients"> {
  const times: number[] = [0];
  const coefficients: number[] = [];
  const shortest: number = SHORTEST_SEGMENT *
    segments.reduce((
    sum: number,
    { seconds }: ITimingSegment,
  ): number => sum + seconds, 0);
  let place: number = from;
  let rate: number = start;
  for (const { seconds, acceleration, jerk } of segments) {
    if (seconds <= shortest) continue;
    coefficients.push(place, rate, acceleration / 2, jerk / 6);
    place +=
      seconds * (rate +
      seconds * (acceleration / 2 +
      (seconds *
      jerk) / 6));
    rate += seconds * (acceleration + (seconds * jerk) / 2);
    times.push(times[times.length - 1] + seconds);
  }
  return { times, coefficients };
}

/** Shortest segment that is more than rounding, a share of the time of all. */
const SHORTEST_SEGMENT = 1e-12;

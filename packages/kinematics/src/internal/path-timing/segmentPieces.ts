import type { ITimingPieces } from "./ITimingPieces";
import type { ITimingSegment } from "./ITimingSegment";

/** Join segments from a place and a speed. A segment without time is left out. */
export function segmentPieces(
  from: number,
  start: number,
  segments: readonly ITimingSegment[],
): ITimingPieces {
  const times: number[] = [0];
  const coefficients: number[] = [];
  let place: number = from;
  let rate: number = start;
  for (const { seconds, acceleration, jerk } of segments) {
    if (seconds > 0) {
      // Even a sub-picosecond ramp can change the speed of the next
      // segment. Integrate it even if its endpoint rounds to the start.
      const next = times[times.length - 1]! + seconds;
      if (next > times[times.length - 1]!) {
        coefficients.push(place, rate, acceleration / 2, jerk / 6);
        times.push(next);
      }
      place +=
        seconds * (rate +
        seconds * (acceleration / 2 +
        (seconds *
        jerk) / 6));
      rate += seconds * (acceleration + (seconds * jerk) / 2);
    }
  }
  return { times, coefficients };
}

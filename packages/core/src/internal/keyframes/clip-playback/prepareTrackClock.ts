import { prepareSegment } from "../keyframeSearch/prepareSegment";
import type { IPreparedTrackClock } from "./IPreparedTrackClock";

/** Own a copy of a track's key times and prepare its segment search and spans. */
export function prepareTrackClock(
  times: readonly number[],
): IPreparedTrackClock {
  const owned: number[] = times.slice();
  const spans: Float64Array = new Float64Array(owned.length - 1);
  for (let lo: number = 0; lo < spans.length; ++lo)
    spans[lo] = owned[lo + 1]! - owned[lo]!;
  return {
    times: owned,
    segmentAt: prepareSegment(
      owned.length,
      (i: number): number => owned[i]!,
      "previous",
    ),
    spans,
  };
}

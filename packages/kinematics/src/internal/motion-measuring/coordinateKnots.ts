import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedBody,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import { listCurveKnots } from "../mass-movement/listCurveKnots";

/** The seconds strictly inside an interval at which one of some coordinates changes its cubic. */
export function coordinateKnots(
  motion: IAutoMovieStagedMotion,
  body: IAutoMovieStagedBody,
  coordinates: Iterable<number>,
  interval: IAutoMovieMotionInterval,
): readonly number[] {
  const curves: Set<number> = new Set();
  for (const coordinate of coordinates) {
    const curve: number = body.coordinates[coordinate]!;
    if (curve >= 0) curves.add(curve);
  }
  // Playback changes at the next pass's start. Keep both sides when its
  // time and the preceding end round to distinct seconds.
  const cuts: Set<number> = new Set();
  for (const curve of curves)
    for (
      const second of
      listCurveKnots(motion.curves[curve]!, interval.start, interval.end)
    )
      if (interval.start < second && second < interval.end) cuts.add(second);
  return Array.from(cuts);
}

import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedBody,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import { curveKnots } from "./curveKnots";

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
  return [...curves].flatMap((curve) =>
    curveKnots(motion.curves[curve]!, interval),
  );
}

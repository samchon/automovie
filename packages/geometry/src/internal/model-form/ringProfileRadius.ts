import type { IAutoMovieModelShapeRing, IAutoMovieVector2 } from "@automovie/interface";

import { meridianPoints } from "./meridianPoints";

/** Outermost sampled radius, including the corners of a profile measured across flats. */
export function ringProfileRadius(profile: IAutoMovieModelShapeRing["profile"]): number {
  const points = profile.every((item): item is IAutoMovieVector2 => "x" in item)
    ? profile
    : meridianPoints(profile, "implicit");
  let radius = 0;
  for (const point of points) radius = Math.max(radius, point.x);
  return radius;
}

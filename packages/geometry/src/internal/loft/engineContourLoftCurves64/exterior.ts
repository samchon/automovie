import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../../geometry/solid/AutoMovieGeometrySolidVector";
import { centroid } from "./centroid";
import { curve } from "./curve";
import { sample } from "./sample";

/**
 * Rotate a closed point list to start at its point farthest from the centroid.
 *
 * The centroid is read from 64 arc-length samples.
 */
export function exterior(
  points: AutoMovieVector3Tuple[],
): AutoMovieVector3Tuple[] {
  const centre: AutoMovieVector3Tuple = centroid(sample(curve(points), 64));
  let offset: number = 0,
    farthest: number = -Infinity;
  points.forEach((p: AutoMovieVector3Tuple, i: number): void => {
    const d: number = AutoMovieGeometrySolidVector.distance(p, centre);
    if (d > farthest) {
      farthest = d;
      offset = i;
    }
  });
  return [...points.slice(offset), ...points.slice(0, offset)];
}

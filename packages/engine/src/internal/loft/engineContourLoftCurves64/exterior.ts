import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { AutoMovieEngineSolidVector } from "../../../geometry/AutoMovieEngineSolidVector";

import { curve } from "./curve";
import { sample } from "./sample";
import { centroid } from "./centroid";

export function exterior(
  points: AutoMovieVector3Tuple[],
): AutoMovieVector3Tuple[] {
  const centre: AutoMovieVector3Tuple = centroid(sample(curve(points), 64));
  let offset: number = 0,
    farthest: number = -Infinity;
  points.forEach((p: AutoMovieVector3Tuple, i: number): void => {
    const d: number = AutoMovieEngineSolidVector.distance(p, centre);
    if (d > farthest) {
      farthest = d;
      offset = i;
    }
  });
  return [...points.slice(offset), ...points.slice(0, offset)];
}

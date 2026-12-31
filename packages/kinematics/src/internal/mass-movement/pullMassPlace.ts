import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IMassWant } from "./IMassWant";

/**
 * Bring a place to what is wanted of it by the shortest way.
 *
 * The strongest is met first. A weaker one moves only along what those before it leave open.
 * Equals along one direction meet at their weighted mean.
 */
export function pullMassPlace(
  place: IAutoMovieVector3,
  wants: readonly IMassWant[],
): IAutoMovieVector3 {
  const rows = wants.flatMap(({ rank, weight, along }) =>
    along.map((one) => ({ rank, weight, ...one })),
  ).sort((a, b) => a.rank - b.rank);
  const met: IAutoMovieVector3[] = [];
  let at: IAutoMovieVector3 = place;
  for (const { rank, direction } of rows) {
    const open: IAutoMovieVector3 = met.reduce(
      (left, one) => AutoMovieGeometryVector3.addScaled(left, one, -AutoMovieGeometryVector3.dot(left, one)),
      direction,
    );
    const length: number = AutoMovieGeometryVector3.length(open);
    if (length < OPEN) continue;
    let [sum, weights]: [number, number] = [0, 0];
    for (const other of rows) {
      const side: number = AutoMovieGeometryVector3.dot(other.direction, direction);
      if (other.rank !== rank || Math.abs(side) < 1 - OPEN) continue;
      sum += other.weight * Math.sign(side) * other.place;
      weights += other.weight;
    }
    if (weights <= 0) continue;
    const way: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(open, 1 / length);
    at = AutoMovieGeometryVector3.addScaled(at, way, (sum / weights - AutoMovieGeometryVector3.dot(direction, at)) / length);
    met.push(way);
  }
  return at;
}

/** Length of the part of a direction that those before it leave open, below which there is none. */
const OPEN: number = 1e-6;

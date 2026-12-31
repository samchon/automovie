import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../../geometry/solid/AutoMovieGeometrySolidVector";
import { centroid } from "./centroid";
import { curve } from "./curve";
import { samePlace } from "./samePlace";
import { sample } from "./sample";

/**
 * Rotate a closed point list to start at its point farthest from the centroid.
 *
 * The centroid is read from 64 arc-length samples. A slit is walked both ways, so its
 * ends occur twice. The start is the farthest point that occurs once, or the farthest
 * of all where every point is repeated.
 */
export function exterior(
  points: AutoMovieVector3Tuple[],
): AutoMovieVector3Tuple[] {
  const ring: AutoMovieVector3Tuple[] = [...points];
  const centre: AutoMovieVector3Tuple = centroid(sample(curve(ring), 64));
  const distances: number[] = ring.map((p: AutoMovieVector3Tuple): number =>
    AutoMovieGeometrySolidVector.distance(p, centre),
  );
  let offset: number = farthest(distances, (): boolean => true) ?? 0;
  if (repeated(offset)) {
    const counts: Map<string, number> = new Map();
    for (const p of ring) counts.set(key(p), (counts.get(key(p)) ?? 0) + 1);
    offset =
      farthest(distances, (i: number): boolean => counts.get(key(ring[i]!)) === 1) ??
      offset;
  }
  return [...ring.slice(offset), ...ring.slice(0, offset)];

  function repeated(at: number): boolean {
    return distances.some(
      (distance: number, i: number): boolean =>
        i !== at &&
        distance === distances[at] &&
        samePlace(ring[i]!, ring[at]!),
    );
  }
}

/** First index of the greatest admitted distance. */
function farthest(
  distances: readonly number[],
  admits: (at: number) => boolean,
): number | undefined {
  let best: number | undefined;
  for (let i: number = 0; i < distances.length; ++i)
    if ((best === undefined || distances[i]! > distances[best]!) && admits(i)) best = i;
  return best;
}

/** Name of a place. Both zeros are written alike. */
function key(p: AutoMovieVector3Tuple): string {
  return `${p[0]},${p[1]},${p[2]}`;
}

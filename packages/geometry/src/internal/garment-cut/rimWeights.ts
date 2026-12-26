import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";

/**
 * Compute normalized chord-length barycentric weights around a closed 3D polygonal rim.
 *
 * Each vertex receives half the sum of its two incident chord lengths divided by the total
 * perimeter, matching the perimeter-length-weighted centroid of the closed loop.
 */
export function rimWeights(
  points: readonly IAutoMovieVector3[],
): readonly number[] {
  const count: number = points.length;
  if (count === 0) return [];
  const chords: readonly number[] = points.map(
    (point: IAutoMovieVector3, index: number): number =>
      AutoMovieGeometryVector3.distance(point, points[(index + 1) % count]!),
  );
  const length: number = chords.reduce(
    (sum: number, chord: number): number => sum + chord,
    0,
  );
  if (length <= 0) return points.map((): number => 1 / count);
  return chords.map(
    (chord: number, index: number): number =>
      (chord + chords[(index + count - 1) % count]!) / (2 * length),
  );
}

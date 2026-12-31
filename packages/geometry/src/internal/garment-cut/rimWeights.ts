import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";

/**
 * Compute normalized chord-length barycentric weights around a closed 3D polygonal rim.
 *
 * Each vertex receives half the sum of its two incident chord lengths divided by the total
 * perimeter, matching the perimeter-length-weighted centroid of the closed loop.
 */
export function rimWeights(
  points: readonly IAutoMovieVector3[],
): readonly number[] {
  return scaledWeights(points);
}

function scaledWeights(points: readonly IAutoMovieVector3[], scaled = false): readonly number[] {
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
  if (!scaled && length > Number.MAX_VALUE / 2) {
    // Halving the final quotient is too late if the perimeter itself overflows.
    const scale = powerOfTwo(-600);
    return scaledWeights(points.map((p) => AutoMovieGeometryVector3.scale(p, scale)), true);
  }
  return chords.map(
    (chord: number, index: number): number =>
      (chord + chords[(index + count - 1) % count]!) / (2 * length),
  );
}

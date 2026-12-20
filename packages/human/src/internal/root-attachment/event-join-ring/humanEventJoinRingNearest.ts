import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanEventJoinRing,
} from "@automovie/interface";

/**
 * Nearest point of a dense ring to p: its phase, the point on the closer
 * neighbouring segment, the distance, and the nearest sample's index. A
 * caller walking a ring in order passes the sample it found last as `guess`:
 * its distance bounds the scan from the first step, so the arc length bound
 * passes over almost every sample.
 */
export function humanEventJoinRingNearest(
  ring: IAutoMovieHumanEventJoinRing.IRing,
  p: AutoMovieVector3Tuple,
  guess?: number,
): IAutoMovieHumanEventJoinRing.NearestResult {
  const n: number = ring.points.length;
  let best: number = 0;
  let distance: number = Infinity;
  let bound: number = Infinity;
  if (guess !== undefined && guess >= 0 && guess < n) {
    const g: AutoMovieVector3Tuple = ring.points[guess]!;
    const square: number =
      (g[0] - p[0]) ** 2 + (g[1] - p[1]) ** 2 + (g[2] - p[2]) ** 2;
    best = guess;
    distance = Math.sqrt(square);
    bound = square * (1 + 1e-9);
  }
  for (let j: number = 0; j < n; ) {
    const q: AutoMovieVector3Tuple = ring.points[j]!;
    const x: number = q[0] - p[0];
    const y: number = q[1] - p[1];
    const z: number = q[2] - p[2];

    // Only a sample that can beat the best pays for the exact length.
    const square: number = x * x + y * y + z * z;
    if (square <= bound) {
      const d: number = Math.hypot(x, y, z);
      if (d < distance) {
        distance = d;
        best = j;
        bound = square * (1 + 1e-9);
      }
    }

    // A sample closes on p by no more than the ring's length to it, so those
    // too near along the ring to come within the bound are passed over.
    const reach: number =
      ring.length[j]! + Math.sqrt(square) - Math.sqrt(bound) - 1e-6;
    let low: number = j + 1;
    let high: number = n;
    while (low < high) {
      const middle: number = (low + high) >> 1;
      if (ring.length[middle]! < reach) low = middle + 1;
      else high = middle;
    }
    j = low;
  }
  // Refine on the two segments beside the nearest sample.
  let point: AutoMovieVector3Tuple = ring.points[best]!;
  for (const other of [(best + n - 1) % n, (best + 1) % n]) {
    const a: AutoMovieVector3Tuple = ring.points[best]!;
    const d: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
      ring.points[other]!,
      a,
    );
    const u: number = Math.max(
      0,
      Math.min(
        1,
        AutoMovieGeometrySolidVector.dot(
          AutoMovieGeometrySolidVector.sub(p, a),
          d,
        ) / Math.max(1e-12, AutoMovieGeometrySolidVector.dot(d, d)),
      ),
    );
    const q: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(
      a,
      AutoMovieGeometrySolidVector.scale(d, u),
    );
    const e: number = AutoMovieGeometrySolidVector.norm(
      AutoMovieGeometrySolidVector.sub(q, p),
    );
    if (e < distance) {
      distance = e;
      point = q;
    }
  }
  return [(2 * Math.PI * best) / n, point, distance, best];
}

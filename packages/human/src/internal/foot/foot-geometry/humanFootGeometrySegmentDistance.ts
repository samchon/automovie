import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Distance from a point to a segment. */
export function humanFootGeometrySegmentDistance(
  p: AutoMovieVector3Tuple,
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
): number {
  const ab: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(b, a);
  const f: number = Math.min(
    1,
    Math.max(
      0,
      AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(p, a), ab) / AutoMovieGeometrySolidVector.dot(ab, ab),
    ),
  );
  return Math.hypot(
    ...AutoMovieGeometrySolidVector.sub(p, AutoMovieGeometrySolidVector.add(a, AutoMovieGeometrySolidVector.scale(ab, f))),
  );
}

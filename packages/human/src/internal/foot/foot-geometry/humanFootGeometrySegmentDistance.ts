import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Distance from a point to a segment. */
export function humanFootGeometrySegmentDistance(
  p: AutoMovieVector3Tuple,
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
): number {
  const ab: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(b, a);
  const f: number = Math.min(
    1,
    Math.max(
      0,
      AutoMovieEngineSolidVector.dot(AutoMovieEngineSolidVector.sub(p, a), ab) / AutoMovieEngineSolidVector.dot(ab, ab),
    ),
  );
  return Math.hypot(
    ...AutoMovieEngineSolidVector.sub(p, AutoMovieEngineSolidVector.add(a, AutoMovieEngineSolidVector.scale(ab, f))),
  );
}

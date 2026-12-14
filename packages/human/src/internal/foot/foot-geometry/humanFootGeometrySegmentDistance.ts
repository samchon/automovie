import { AutoMovieCoreSolidVector } from "@automovie/core";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Distance from a point to a segment. */
export function humanFootGeometrySegmentDistance(
  p: AutoMovieVector3Tuple,
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
): number {
  const ab: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.sub(b, a);
  const f: number = Math.min(
    1,
    Math.max(
      0,
      AutoMovieCoreSolidVector.dot(AutoMovieCoreSolidVector.sub(p, a), ab) / AutoMovieCoreSolidVector.dot(ab, ab),
    ),
  );
  return Math.hypot(
    ...AutoMovieCoreSolidVector.sub(p, AutoMovieCoreSolidVector.add(a, AutoMovieCoreSolidVector.scale(ab, f))),
  );
}

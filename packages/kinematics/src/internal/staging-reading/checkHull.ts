import {
  AutoMovieGeometryRigReadingOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** Test whether the points of a hull span a volume. */
export function checkHull(
  report: AutoMovieGeometryRigReadingOperations.IReadingReport,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  points: readonly IAutoMovieVector3[],
): void {
  const first: IAutoMovieVector3 | undefined = points[0];
  const ways: readonly IAutoMovieVector3[] = first
    ? points.map((point: IAutoMovieVector3): IAutoMovieVector3 =>
        AutoMovieGeometryVector3.subtract(point, first),
      )
    : [];
  const long: IAutoMovieVector3 = farthest((way: IAutoMovieVector3): number =>
    AutoMovieGeometryVector3.dot(way, way),
  );
  const side: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(
    long,
    farthest((way: IAutoMovieVector3): number => {
      const cross: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(long, way);
      return AutoMovieGeometryVector3.dot(cross, cross);
    }),
  );
  const high: IAutoMovieVector3 = farthest((way: IAutoMovieVector3): number =>
    Math.abs(AutoMovieGeometryVector3.dot(side, way)),
  );
  if (
    Math.abs(AutoMovieGeometryVector3.dot(side, high)) >
    AutoMovieGeometryRigReadingOperations.ROUNDING * AutoMovieGeometryVector3.length(side) * AutoMovieGeometryVector3.length(long)
  )
    return;
  AutoMovieGeometryRigReadingOperations.addFinding(report, {
    kind: "range",
    segments: [...segments, "points"],
    value: points.length,
    expected: "Four points at least that do not lie in one plane",
    reason: "The points span no volume.",
    fix: "Add a point beside the plane, or state another shape.",
  });

  function farthest(
    measure: (way: IAutoMovieVector3) => number,
  ): IAutoMovieVector3 {
    let found: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    let best: number = 0;
    for (let i: number = 0; i < ways.length; ++i) {
      const way: IAutoMovieVector3 = ways[i]!;
      const score: number = measure(way);
      if (score > best) {
        best = score;
        found = way;
      }
    }
    return found;
  }
}

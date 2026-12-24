import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IReadingReport } from "./IReadingReport";
import { ROUNDING } from "./ROUNDING";
import type { ReadingPath } from "./ReadingPath";
import { addFinding } from "./addFinding";

/** Test whether the points of a hull span a volume. */
export function checkHull(
  report: IReadingReport,
  segments: ReadingPath,
  points: readonly IAutoMovieVector3[],
): void {
  const first: IAutoMovieVector3 | undefined = points[0];
  const ways: readonly IAutoMovieVector3[] = first
    ? points.map((point: IAutoMovieVector3): IAutoMovieVector3 =>
        V.subtract(point, first),
      )
    : [];
  const long: IAutoMovieVector3 = farthest((way: IAutoMovieVector3): number =>
    V.length(way),
  );
  const side: IAutoMovieVector3 = V.cross(
    long,
    farthest((way: IAutoMovieVector3): number => V.length(V.cross(long, way))),
  );
  const high: IAutoMovieVector3 = farthest((way: IAutoMovieVector3): number =>
    Math.abs(V.dot(side, way)),
  );
  if (Math.abs(V.dot(side, high)) > ROUNDING * V.length(side) * V.length(long))
    return;
  addFinding(report, {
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
    for (const way of ways) if (measure(way) > measure(found)) found = way;
    return found;
  }
}

import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";

/**
 * Total surface area of a triangulated 3D sheet, square metres.
 *
 * @param points Vertex positions, metres.
 * @param triangles Three vertex indices per triangle.
 */
export function measureSheetArea(
  points: readonly IAutoMovieVector3[],
  triangles: Uint32Array,
): number {
  let twice: number = 0;
  for (let first: number = 0; first < triangles.length; first += 3) {
    const a: IAutoMovieVector3 = points[triangles[first]!]!;
    const b: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
      points[triangles[first + 1]!]!,
      a,
    );
    const c: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
      points[triangles[first + 2]!]!,
      a,
    );
    twice += AutoMovieGeometryVector3.length(
      AutoMovieGeometryVector3.cross(b, c),
    );
  }
  return twice / 2;
}

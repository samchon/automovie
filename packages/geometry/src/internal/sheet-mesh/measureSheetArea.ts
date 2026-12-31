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
  const normal: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  let twice: number = 0;
  for (let first: number = 0; first < triangles.length; first += 3) {
    AutoMovieGeometryVector3.crossDifferenceInto(
      normal,
      points[triangles[first]!]!,
      points[triangles[first + 1]!]!,
      points[triangles[first + 2]!]!,
    );
    twice += AutoMovieGeometryVector3.length(normal);
  }
  return twice / 2;
}

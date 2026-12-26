import type {
  IAutoMovieRigSiteOnLoose,
  IAutoMovieVector3,
} from "@automovie/interface";

import { closestPointOnTriangle } from "../triangle-geometry/closestPointOnTriangle";

/**
 * Find the vertices and barycentric weights (summing to 1) of the triangle in a mesh whose
 * weighted mean is the point on the mesh nearest to `place`.
 *
 * @param points Mesh vertex positions, metres.
 * @param triangles Three vertex indices per triangle.
 * @param place Query point in the mesh's frame, metres.
 */
export function carryingPoints(
  points: readonly IAutoMovieVector3[],
  triangles: Uint32Array,
  place: IAutoMovieVector3,
): readonly IAutoMovieRigSiteOnLoose.IPoint[] {
  const shares: Float64Array = new Float64Array(3);
  let least: number = Infinity;
  let best: readonly IAutoMovieRigSiteOnLoose.IPoint[] = [];
  for (let first: number = 0; first < triangles.length; first += 3) {
    const a: IAutoMovieVector3 = points[triangles[first]!]!;
    const b: IAutoMovieVector3 = points[triangles[first + 1]!]!;
    const c: IAutoMovieVector3 = points[triangles[first + 2]!]!;
    const far: number = closestPointOnTriangle(
      place.x,
      place.y,
      place.z,
      a.x,
      a.y,
      a.z,
      b.x,
      b.y,
      b.z,
      c.x,
      c.y,
      c.z,
      shares,
    );
    if (far >= least) continue;
    least = far;
    best = Array.from(
      shares,
      (weight: number, corner: number): IAutoMovieRigSiteOnLoose.IPoint => ({
        index: triangles[first + corner]!,
        weight,
      }),
    ).filter(
      ({ weight }: IAutoMovieRigSiteOnLoose.IPoint): boolean => weight > 0,
    );
  }
  return best;
}

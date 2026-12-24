import { AutoMovieGeometryTriangleGeometryOperations } from "@automovie/geometry";
import type {
  IAutoMovieRigSiteOnLoose,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The points of a mesh that carry a place, with weights that sum to 1. Their weighted mean is
 * the place of the mesh that is nearest to it.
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
    const [a, b, c] = [0, 1, 2].map((corner) => points[triangles[first + corner]!]!) as
      [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];
    const far: number = AutoMovieGeometryTriangleGeometryOperations.closestPointOnTriangle(
      place.x, place.y, place.z, a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, shares,
    );
    if (far >= least) continue;
    least = far;
    best = Array.from(shares, (weight, corner) => ({ index: triangles[first + corner]!, weight }))
      .filter(({ weight }) => weight > 0);
  }
  return best;
}

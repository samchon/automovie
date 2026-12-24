import { AutoMovieGeometrySolidMeshConstraints } from "../../geometry/solid/AutoMovieGeometrySolidMeshConstraints";
import type { IAutoMovieSolidMeshPlan } from "../../geometry/solid/IAutoMovieSolidMeshPlan";

/*
 * A triangle side's unoriented identity with its relative cover turn.
 */
export function solidMeshTriangleEdgeKey(
  triangle: IAutoMovieSolidMeshPlan.ITriangle,
  corner: number,
): string {
  const next: number = (corner + 1) % 3;
  return AutoMovieGeometrySolidMeshConstraints.turnKey(
    triangle.vertices[corner]!,
    triangle.vertices[next]!,
    triangle.lifts[next]! - triangle.lifts[corner]!,
  );
}

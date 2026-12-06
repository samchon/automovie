import type { IAutoMovieSolidMeshPlan } from "@automovie/interface";

import { AutoMovieEngineSolidMeshConstraints } from "../../geometry/AutoMovieEngineSolidMeshConstraints";

/*
 * A triangle side's unoriented identity with its relative cover turn.
 */
export function solidMeshTriangleEdgeKey(
  triangle: IAutoMovieSolidMeshPlan.ITriangle,
  corner: number,
): string {
  const next: number = (corner + 1) % 3;
  return AutoMovieEngineSolidMeshConstraints.turnKey(
    triangle.vertices[corner]!,
    triangle.vertices[next]!,
    triangle.lifts[next]! - triangle.lifts[corner]!,
  );
}

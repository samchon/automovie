import type { IAutoMovieSolidMeshPlan } from "@automovie/interface";

import { AutoMovieCoreSolidMeshConstraints } from "../../geometry/solid/AutoMovieCoreSolidMeshConstraints";

/*
 * A triangle side's unoriented identity with its relative cover turn.
 */
export function solidMeshTriangleEdgeKey(
  triangle: IAutoMovieSolidMeshPlan.ITriangle,
  corner: number,
): string {
  const next: number = (corner + 1) % 3;
  return AutoMovieCoreSolidMeshConstraints.turnKey(
    triangle.vertices[corner]!,
    triangle.vertices[next]!,
    triangle.lifts[next]! - triangle.lifts[corner]!,
  );
}

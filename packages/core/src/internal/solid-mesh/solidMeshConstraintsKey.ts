import type { IAutoMovieSolidMeshConstraints } from "@automovie/interface";

import { solidMeshConstraintsTurnKey } from "./solidMeshConstraintsTurnKey";

export function solidMeshConstraintsKey(
  edge: IAutoMovieSolidMeshConstraints.ISegment,
): string {
  return solidMeshConstraintsTurnKey(edge.a, edge.b, edge.turn);
}

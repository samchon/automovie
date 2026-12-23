
import { solidMeshConstraintsTurnKey } from "./solidMeshConstraintsTurnKey";
import type { IAutoMovieSolidMeshConstraints } from "../../geometry/solid/IAutoMovieSolidMeshConstraints";

export function solidMeshConstraintsKey(
  edge: IAutoMovieSolidMeshConstraints.ISegment,
): string {
  return solidMeshConstraintsTurnKey(edge.a, edge.b, edge.turn);
}

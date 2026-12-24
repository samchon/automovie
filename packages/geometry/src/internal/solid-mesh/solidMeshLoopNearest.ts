
import { solidCycleFoot } from "../solid-cycle/solidCycleFoot";
import type { IAutoMovieSolidMesh } from "../../geometry/solid/IAutoMovieSolidMesh";

export function solidMeshLoopNearest(
  loop: IAutoMovieSolidMesh.ILoop,
  points: readonly [number, number][],
  period: number | undefined,
): number {
  let sum: number = 0;
  for (const p of points)
    sum += solidCycleFoot(loop, p[0], p[1], period).distance;
  return sum / points.length;
}

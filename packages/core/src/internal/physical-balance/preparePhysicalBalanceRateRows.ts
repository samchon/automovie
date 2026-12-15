import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysics } from "../../physics/dynamics/AutoMovieCorePhysics";

export function preparePhysicalBalanceRateRows(
  dt: number,
): (
  limit: number,
  total: AutoMovieCorePhysicalPlanarPolygon.IPoint,
) => AutoMovieCorePhysics.ISolveDenseActiveSetRow[] {
  return (
    limit: number,
    total: AutoMovieCorePhysicalPlanarPolygon.IPoint,
  ): AutoMovieCorePhysics.ISolveDenseActiveSetRow[] => {
    if (limit === Infinity) return [];
    const step: number = dt * limit;
    return [
      { a: [1, 0, 1, 0], b: total.x + step },
      { a: [0, 1, 0, 1], b: total.y + step },
      { a: [-1, 0, -1, 0], b: -(total.x - step) },
      { a: [0, -1, 0, -1], b: -(total.y - step) },
    ];
  };
}

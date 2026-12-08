import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import type { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";

export function preparePhysicalBalanceRateRows(
  dt: number,
): (
  limit: number,
  total: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
) => AutoMovieEnginePhysics.ISolveDenseActiveSetRow[] {
  return (
    limit: number,
    total: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
  ): AutoMovieEnginePhysics.ISolveDenseActiveSetRow[] => {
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

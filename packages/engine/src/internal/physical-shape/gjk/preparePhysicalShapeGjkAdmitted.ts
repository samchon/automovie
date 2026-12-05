import type { AutoMovieEnginePhysicsGjkTypes } from "../../../physics/AutoMovieEnginePhysicsGjkTypes";
import { admitsGjkFloor } from "./admitsGjkFloor";
import { admitsGjkPoints } from "./admitsGjkPoints";
import { admitsGjkRadius } from "./admitsGjkRadius";
import { certifyGjkDistance } from "./certifyGjkDistance";
import { GjkEnclosure } from "./GjkEnclosure";
import { probeGjkExact } from "./probeGjkExact";
import { toGjkExactInterval } from "./toGjkExactInterval";
import { toGjkExactVector } from "./toGjkExactVector";
import { unresolvedGjkBound } from "./unresolvedGjkBound";

/**
 * Prepare certified signed-distance queries over solids admitted once.
 *
 * `admit` scans a solid's radius and core once; `query` runs the cold
 * certified GJK on two admissions without scanning them again. A refused
 * floor or solid yields an unresolved bound.
 */
export function preparePhysicalShapeGjkAdmitted(
  floor?: number,
): AutoMovieEnginePhysicsGjkTypes.IAdmittedQueries {
  const resolvable: boolean = admitsGjkFloor(floor);
  const arithmetic: GjkEnclosure = new GjkEnclosure();
  return {
    admit: (solid) => {
      const { points, radius } = solid;
      return admitsGjkRadius(radius) && admitsGjkPoints(points)
        ? { points, radius }
        : undefined;
    },
    query: (a, b, axis) =>
      resolvable && a !== undefined && b !== undefined
        ? certifyGjkDistance(
            a.points,
            b.points,
            toGjkExactVector,
            probeGjkExact,
            arithmetic.add(
              toGjkExactInterval(a.radius),
              toGjkExactInterval(b.radius),
            ),
            floor,
            axis,
            arithmetic,
          )
        : unresolvedGjkBound(),
  };
}

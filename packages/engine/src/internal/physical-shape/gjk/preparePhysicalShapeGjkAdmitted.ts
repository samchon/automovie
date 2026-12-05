import type { AutoMovieEnginePhysicsGjkTypes } from "../../../physics/AutoMovieEnginePhysicsGjkTypes";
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
 * `admit` refuses an empty core or a negative radius once; `query` runs the
 * cold certified GJK on two admissions. A refused solid yields an unresolved
 * bound.
 */
export function preparePhysicalShapeGjkAdmitted(
  floor?: number,
): AutoMovieEnginePhysicsGjkTypes.IAdmittedQueries {
  const arithmetic: GjkEnclosure = new GjkEnclosure();
  return {
    admit: (solid) => {
      const { points, radius } = solid;
      return admitsGjkRadius(radius) && admitsGjkPoints(points)
        ? { points, radius }
        : undefined;
    },
    query: (a, b, axis) =>
      a !== undefined && b !== undefined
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

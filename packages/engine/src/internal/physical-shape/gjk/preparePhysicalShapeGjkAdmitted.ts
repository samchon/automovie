import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEnginePhysicsGjkTypes } from "../../../physics/AutoMovieEnginePhysicsGjkTypes";
import { GJK_ADMITTED_COORDS } from "./GJK_ADMITTED_COORDS";
import { GjkEnclosure } from "./GjkEnclosure";
import { admitsGjkPoints } from "./admitsGjkPoints";
import { admitsGjkRadius } from "./admitsGjkRadius";
import { certifyGjkDistance } from "./certifyGjkDistance";
import { probeGjkExact } from "./probeGjkExact";
import { toGjkExactInterval } from "./toGjkExactInterval";
import { toGjkExactVector } from "./toGjkExactVector";
import { unresolvedGjkBound } from "./unresolvedGjkBound";

/**
 * Prepare certified signed-distance queries over solids admitted once.
 *
 * `admit` refuses an empty core or a negative radius once and packs the core
 * coordinates into a flat `Float64Array` for contiguous two-pass support
 * probes; `query` runs the cold certified GJK on two admissions. A refused
 * solid yields an unresolved bound.
 */
export function preparePhysicalShapeGjkAdmitted(
  floor?: number,
): AutoMovieEnginePhysicsGjkTypes.IAdmittedQueries {
  const arithmetic: GjkEnclosure = new GjkEnclosure();
  return {
    admit: (solid) => {
      const { points, radius } = solid;
      if (!admitsGjkRadius(radius) || !admitsGjkPoints(points))
        return undefined;
      const count: number = points.length;
      const coords: Float64Array = new Float64Array(count * 3);
      for (let i: number = 0, o: number = 0; i < count; ++i, o += 3) {
        const p: IAutoMovieVector3 = points[i]!;
        coords[o] = p.x;
        coords[o + 1] = p.y;
        coords[o + 2] = p.z;
      }
      const admitted: IPackedAdmittedSolid = {
        points,
        radius,
        [GJK_ADMITTED_COORDS]: coords,
      };
      return admitted;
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
            (a as IPackedAdmittedSolid)[GJK_ADMITTED_COORDS],
            (b as IPackedAdmittedSolid)[GJK_ADMITTED_COORDS],
          )
        : unresolvedGjkBound(),
  };
}

interface IPackedAdmittedSolid
  extends AutoMovieEnginePhysicsGjkTypes.IAdmittedSolid {
  readonly [GJK_ADMITTED_COORDS]?: Float64Array;
}

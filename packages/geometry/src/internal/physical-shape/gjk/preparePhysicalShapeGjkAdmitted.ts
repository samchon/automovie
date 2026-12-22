import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieGeometryPhysicsGjkTypes } from "../../../physics/collision/AutoMovieGeometryPhysicsGjkTypes";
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
): AutoMovieGeometryPhysicsGjkTypes.IAdmittedQueries {
  const arithmetic: GjkEnclosure = new GjkEnclosure();
  const workspaceSlot: { value: unknown } = { value: undefined };
  let queryBusy: boolean = false;
  return {
    admit: (solid) => {
      const radius: number = solid.radius;
      if (!admitsGjkRadius(radius)) return undefined;
      const packed: Float64Array | undefined = (solid as IPackedAdmittedSolid)[
        GJK_ADMITTED_COORDS
      ];
      if (packed !== undefined) {
        return packed.length > 0 ? (solid as IPackedAdmittedSolid) : undefined;
      }
      const points: readonly IAutoMovieVector3[] = solid.points;
      if (!admitsGjkPoints(points)) return undefined;
      const count: number = points.length;
      const coords: Float64Array = new Float64Array(count * 3);
      for (let i: number = 0; i < count; ++i) {
        const o: number = 3 * i;
        const p: IAutoMovieVector3 = points[i]!;
        coords[o] = p.x;
        coords[o + 1] = p.y;
        coords[o + 2] = p.z;
      }
      const admitted: IPackedAdmittedSolid = {
        points,
        radius,
      };
      Object.defineProperty(admitted, GJK_ADMITTED_COORDS, { value: coords });
      return admitted;
    },
    query: (a, b, axis) => {
      if (a === undefined || b === undefined) return unresolvedGjkBound();
      const aCoords: Float64Array | undefined = (a as IPackedAdmittedSolid)[
        GJK_ADMITTED_COORDS
      ];
      const bCoords: Float64Array | undefined = (b as IPackedAdmittedSolid)[
        GJK_ADMITTED_COORDS
      ];
      const sumRadius: readonly [number, number] =
        a.radius === 0 && b.radius === 0
          ? ZERO_RADIUS
          : arithmetic.add(
              toGjkExactInterval(a.radius),
              toGjkExactInterval(b.radius),
            );
      const ownSlot: { value: unknown } | undefined = queryBusy
        ? undefined
        : workspaceSlot;
      if (ownSlot !== undefined) queryBusy = true;
      try {
        return certifyGjkDistance(
          aCoords !== undefined ? EMPTY_POINTS : a.points,
          bCoords !== undefined ? EMPTY_POINTS : b.points,
          toGjkExactVector,
          probeGjkExact,
          sumRadius,
          floor,
          axis,
          arithmetic,
          aCoords,
          bCoords,
          ownSlot,
        );
      } finally {
        if (ownSlot !== undefined) queryBusy = false;
      }
    },
  };
}

const EMPTY_POINTS: readonly IAutoMovieVector3[] = [];
const ZERO_RADIUS: readonly [number, number] = [0, 0];

interface IPackedAdmittedSolid
  extends AutoMovieGeometryPhysicsGjkTypes.IAdmittedSolid {
  readonly [GJK_ADMITTED_COORDS]?: Float64Array;
}

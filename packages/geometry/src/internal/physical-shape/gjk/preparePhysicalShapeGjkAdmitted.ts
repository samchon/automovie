import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieGeometryPhysicsGjkTypes } from "../../../physics/collision/AutoMovieGeometryPhysicsGjkTypes";
import { GJK_ADMITTED_COORDS } from "./GJK_ADMITTED_COORDS";
import { GjkEnclosure } from "./GjkEnclosure";
import { admitsGjkPoints } from "./admitsGjkPoints";
import { admitsGjkRadius } from "./admitsGjkRadius";
import { certifyGjkDistance } from "./certifyGjkDistance";
import { toGjkExactInterval } from "./toGjkExactInterval";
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
      const admitted: IPackedAdmittedSolid = {
        points,
        radius,
      };
      Object.defineProperty(admitted, GJK_ADMITTED_COORDS, { value: pack(points) });
      return admitted;
    },
    query: (a, b, axis) => {
      if (a === undefined || b === undefined) return unresolvedGjkBound();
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
          (a as IPackedAdmittedSolid)[GJK_ADMITTED_COORDS] ?? pack(a.points),
          (b as IPackedAdmittedSolid)[GJK_ADMITTED_COORDS] ?? pack(b.points),
          sumRadius,
          floor,
          axis,
          arithmetic,
          ownSlot,
        );
      } finally {
        if (ownSlot !== undefined) queryBusy = false;
      }
    },
  };
}

/** Lay points out as x, y, z after each other. */
function pack(points: readonly IAutoMovieVector3[]): Float64Array {
  const coords: Float64Array = new Float64Array(3 * points.length);
  for (let i: number = 0; i < points.length; ++i) {
    const p: IAutoMovieVector3 = points[i]!;
    coords[3 * i] = p.x;
    coords[3 * i + 1] = p.y;
    coords[3 * i + 2] = p.z;
  }
  return coords;
}

const ZERO_RADIUS: readonly [number, number] = [0, 0];

interface IPackedAdmittedSolid
  extends AutoMovieGeometryPhysicsGjkTypes.IAdmittedSolid {
  readonly [GJK_ADMITTED_COORDS]?: Float64Array;
}

import type {
  IAutoMovieRigSolid,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePhysicalShapeSpan } from "../physical-shape-reads/preparePhysicalShapeSpan";

const STILL: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/**
 * Find the least and greatest projection of a link's convex physical solids along a unit
 * axis through its origin, metres.
 *
 * Skips cylinders, meshes, and terrains (which do not define convex wheel-body bounds).
 *
 * @returns `[low, high]` along `axis`, or `null` when no convex physical solid contributes.
 */
export function solidsSpanAlongAxis(
  solids: readonly IAutoMovieRigSolid[],
  axis: IAutoMovieVector3,
): readonly [number, number] | null {
  let low: number = Infinity;
  let high: number = -Infinity;
  for (const solid of solids) {
    if (
      solid.kind === "cylinder" ||
      solid.kind === "mesh" ||
      solid.kind === "terrain"
    )
      continue;
    const span: readonly [number, number] = preparePhysicalShapeSpan(solid)(
      STILL,
      axis,
    );
    low = Math.min(low, span[0]);
    high = Math.max(high, span[1]);
  }
  return low <= high ? [low, high] : null;
}

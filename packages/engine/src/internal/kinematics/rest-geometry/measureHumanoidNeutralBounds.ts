import type { IAutoMoviePhysicalSegment } from "@automovie/interface";

import type { AutoMovieEngineKinematics } from "../../../kinematics/AutoMovieEngineKinematics";
import { physicalShapeBoundsImplementation } from "../../../physics/internal/physicalShapeBoundsImplementation";

/**
 * Measure one segment: every original collider contributes in original
 * shape/component order.
 */
export function measureHumanoidNeutralBounds(
  segment: IAutoMoviePhysicalSegment,
): AutoMovieEngineKinematics.IHumanoidNeutralBounds {
  const bounds: AutoMovieEngineKinematics.IHumanoidNeutralBounds = {
    min: { x: Infinity, y: Infinity, z: Infinity },
    max: { x: -Infinity, y: -Infinity, z: -Infinity },
  };
  for (const shape of segment.shapes) {
    const next: AutoMovieEngineKinematics.IHumanoidNeutralBounds =
      physicalShapeBoundsImplementation.preparePhysicalShapeBounds(shape)(
        segment.neutral,
      );
    for (const axis of AXES) {
      bounds.min[axis] = Math.min(bounds.min[axis], next.min[axis]);
      bounds.max[axis] = Math.max(bounds.max[axis], next.max[axis]);
    }
  }
  return bounds;
}

/**
 * Preserve the original component update order without a per-shape axis array.
 */
const AXES: readonly ("x" | "y" | "z")[] = ["x", "y", "z"];

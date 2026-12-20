import { AutoMovieGeometryPhysics } from "@automovie/geometry";
import { AutoMoviePhysicsVectorsOperations } from "@automovie/physics";
import type { IAutoMoviePhysicalSegment } from "@automovie/interface";

import type { IHumanoidNeutralBounds } from "../../humanoid-body-measure/IHumanoidNeutralBounds";

const preparePhysicalShapeBounds = AutoMovieGeometryPhysics.preparePhysicalShapeBounds;
const AXES = AutoMoviePhysicsVectorsOperations.AXES;

/**
 * Measure one segment: every original collider contributes in original
 * shape/component order.
 */
export function measureHumanoidNeutralBounds(
  segment: IAutoMoviePhysicalSegment,
): IHumanoidNeutralBounds {
  const bounds: IHumanoidNeutralBounds = {
    min: { x: Infinity, y: Infinity, z: Infinity },
    max: { x: -Infinity, y: -Infinity, z: -Infinity },
  };
  for (const shape of segment.shapes) {
    const next: IHumanoidNeutralBounds =
      preparePhysicalShapeBounds(shape)(segment.neutral);
    for (const axis of AXES) {
      bounds.min[axis] = Math.min(bounds.min[axis], next.min[axis]);
      bounds.max[axis] = Math.max(bounds.max[axis], next.max[axis]);
    }
  }
  return bounds;
}

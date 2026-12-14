import { AutoMovieCorePhysics } from "@automovie/core";
import type { IAutoMovieMotionHumanColliders } from "@automovie/interface";

import { prepareHumanShapeFraming } from "../../pose-clearance/prepareHumanShapeFraming";

/** Share shape-local readers while evaluating every pose in its own frame. */
export function prepareObstacleShape(
  shape: Shape,
): {
  frame: ReturnType<typeof prepareHumanShapeFraming>;
  distance: ReturnType<typeof AutoMovieCorePhysics.preparePhysicalShapeSegmentDistance>;
} {
  return {
    frame: prepareHumanShapeFraming(shape),
    distance: AutoMovieCorePhysics.preparePhysicalShapeSegmentDistance(shape),
  };
}

/** A collider's immutable geometry, independent of the bone that poses it. */
type Shape = IAutoMovieMotionHumanColliders.IPlaced["shapes"][number];

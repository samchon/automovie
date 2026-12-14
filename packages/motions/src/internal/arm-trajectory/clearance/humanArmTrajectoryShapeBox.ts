import { AutoMovieCorePhysics } from "@automovie/core";
import type { IAutoMovieMotionHumanArmGeometry } from "@automovie/interface";

import type { HumanArmTrajectoryBox } from "./HumanArmTrajectoryBox";

/** A placed collider's bounds from the physical shape owner. */
export function humanArmTrajectoryShapeBox(
  shape: IAutoMovieMotionHumanArmGeometry.IShape,
): HumanArmTrajectoryBox {
  return AutoMovieCorePhysics.preparePhysicalShapeBounds(shape.shape)(
    shape.pose,
  );
}

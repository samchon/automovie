import type { IAutoMoviePreparePhysicalGeometry } from "@automovie/interface";

import { AutoMovieCorePhysics } from "../../physics/dynamics/AutoMovieCorePhysics";

/** Read the lowest world height of a collider's shape in its current placement. */
export function readNativePhysicalGeometryMinimumY(
  collider: IAutoMoviePreparePhysicalGeometry.ICollider,
): number {
  return AutoMovieCorePhysics.preparePhysicalShapeBoundsLowest(
    collider.shape,
  )(collider.pose);
}

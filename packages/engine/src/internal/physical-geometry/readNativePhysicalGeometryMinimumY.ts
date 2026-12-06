import type { IAutoMoviePreparePhysicalGeometry } from "@automovie/interface";

import { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";

/** Read the lowest world height of a collider's shape in its current placement. */
export function readNativePhysicalGeometryMinimumY(
  collider: IAutoMoviePreparePhysicalGeometry.ICollider,
): number {
  return AutoMovieEnginePhysics.preparePhysicalShapeBoundsLowest(
    collider.shape,
  )(collider.pose);
}

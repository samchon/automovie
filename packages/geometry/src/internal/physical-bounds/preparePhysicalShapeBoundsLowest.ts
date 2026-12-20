import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { preparePhysicalShapeBoundsLowestFromParent } from "./preparePhysicalShapeBoundsLowestFromParent";

/** Read the shape's minimum world Y from a complete parent pose. */
export function preparePhysicalShapeBoundsLowest(
  shape: IAutoMoviePhysicalShape,
): (pose: IAutoMovieRigidTransform) => number {
  const lowest: ReturnType<typeof preparePhysicalShapeBoundsLowestFromParent> =
    preparePhysicalShapeBoundsLowestFromParent(shape);
  return (pose) => lowest(pose.position.y, pose.rotation);
}

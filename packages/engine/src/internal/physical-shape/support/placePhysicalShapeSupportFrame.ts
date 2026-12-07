import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import type { IPlacedPhysicalShapeSupport } from "./IPlacedPhysicalShapeSupport";
import { inverse as inverseQuaternion } from "../../rotation/quaternion/inverse";

/** Bind support directions to a shape frame already composed for this pose. */
export function placePhysicalShapeSupportFrame(
  rotation: IAutoMovieQuaternion,
  centre: IAutoMovieVector3,
): IPlacedPhysicalShapeSupport {
  return {
    rotation,
    centre,
    inverse: inverseQuaternion(rotation),
  };
}

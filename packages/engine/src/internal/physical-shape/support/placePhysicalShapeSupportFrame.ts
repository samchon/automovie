import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
import type { IPlacedPhysicalShapeSupport } from "./IPlacedPhysicalShapeSupport";

/** Bind support directions to a shape frame already composed for this pose. */
export function placePhysicalShapeSupportFrame(
  rotation: IAutoMovieQuaternion,
  centre: IAutoMovieVector3,
): IPlacedPhysicalShapeSupport {
  return {
    rotation,
    centre,
    inverse: AutoMovieEngineQuaternion.inverse(rotation),
  };
}

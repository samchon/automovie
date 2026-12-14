import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type { IAutoMovieTransform } from "@automovie/interface";

import { buildingFrame } from "./buildingFrame";

/**
 * Orient geometry authored in XY so the planar y becomes the building Z.
 */
export function buildingHorizontalPlate(y: number): IAutoMovieTransform {
  return buildingFrame(
    AutoMovieCoreVector3.create(0, y, 0),
    AutoMovieCoreQuaternion.prepareAxisAngle(
      AutoMovieCoreVector3.create(1, 0, 0),
    )(90),
  );
}

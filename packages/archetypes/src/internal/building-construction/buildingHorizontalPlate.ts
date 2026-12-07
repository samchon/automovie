import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieTransform } from "@automovie/interface";

import { buildingFrame } from "./buildingFrame";

/**
 * Orient geometry authored in XY so the planar y becomes the building Z.
 */
export function buildingHorizontalPlate(y: number): IAutoMovieTransform {
  return buildingFrame(
    AutoMovieEngineVector3.create(0, y, 0),
    AutoMovieEngineQuaternion.prepareAxisAngle(
      AutoMovieEngineVector3.create(1, 0, 0),
    )(90),
  );
}

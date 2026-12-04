import { AutoMovieEnginePhysics } from "@automovie/engine";
import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import {
  prepareHumanShapeFramingSphere,
} from "../pose-clearance/prepareHumanShapeFramingSphere";

export function prepareHumanColliderDistanceShape(shape: IAutoMoviePhysicalShape) {
  return {
    sphere: prepareHumanShapeFramingSphere(shape),
    distance: AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(shape),
  };
}

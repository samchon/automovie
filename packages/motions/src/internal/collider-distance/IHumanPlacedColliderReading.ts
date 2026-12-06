import type { IAutoMovieMotionHumanColliders } from "@automovie/interface";

import type { IHumanColliderDistanceShapeReading } from "./IHumanColliderDistanceShapeReading";

/**
 * A placed shape's bone and prepared readings.
 */
export interface IHumanPlacedColliderReading extends IHumanColliderDistanceShapeReading {
  bone: IAutoMovieMotionHumanColliders.IPlaced["bone"];
}

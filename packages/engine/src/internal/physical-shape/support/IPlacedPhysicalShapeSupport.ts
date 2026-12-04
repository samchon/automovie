import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { IPhysicalShapeFrame } from "../frame/IPhysicalShapeFrame";

/*
 * A convex collider placed in the world, read by any number of directions.
 */
export interface IPlacedPhysicalShapeSupport extends IPhysicalShapeFrame {
  inverse: IAutoMovieQuaternion;
}

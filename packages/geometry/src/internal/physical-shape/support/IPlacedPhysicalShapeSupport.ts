import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { IPhysicalShapeFrame } from "../frame/IPhysicalShapeFrame";

/** A convex collider placed in the world for its support readings. */
export interface IPlacedPhysicalShapeSupport extends IPhysicalShapeFrame {
  /** Inverse of the world rotation. */
  inverse: IAutoMovieQuaternion;
}

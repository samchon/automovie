import type { IAutoMovieQuaternion } from "@automovie/interface";

/** A target for an axial bar: an authored world orientation. */
export interface IQuadrupedPosePlanRotationGoal {
  /** Selects an orientation target. */
  kind: "rotation";

  /** The bar's world orientation, a unit quaternion. */
  rotation: IAutoMovieQuaternion;
}

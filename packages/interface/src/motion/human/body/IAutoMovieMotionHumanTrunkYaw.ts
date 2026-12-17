import type { IAutoMovieMotionHumanQuantity } from "../authoring/IAutoMovieMotionHumanQuantity";

/** A turn by a stated yaw. */
export interface IAutoMovieMotionHumanTrunkYaw {
  /** The variant. */
  type: "yaw";

  /** The yaw at the influence's full weight, degrees, positive toward the performer's left. */
  degrees: number | IAutoMovieMotionHumanQuantity;
}

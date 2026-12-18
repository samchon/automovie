import type { IAutoMovieMotionHumanQuantity } from "../authoring/IAutoMovieMotionHumanQuantity";

/** A turn by a stated yaw. */
export interface IAutoMovieMotionHumanTrunkYaw {
  /** The variant. */
  type: "yaw";

  /** The yaw at the influence's full weight, degrees, positive toward the performer's left. */
  degrees: number | IAutoMovieMotionHumanQuantity;

  /**
   * What the yaw is counted from: where the trunk stands as the window opens
   * (`entry`), or the hips' facing (`hips`), so a trunk already turned that far
   * stays. `entry` when absent.
   */
  from?: "entry" | "hips";
}

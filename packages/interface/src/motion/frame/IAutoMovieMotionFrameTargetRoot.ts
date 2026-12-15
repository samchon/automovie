/**
 * An entity's root frame: a performer's posture root turned by its yaw, pitch
 * and roll, or a prop's, a vehicle's or an animal's placed frame.
 */
export interface IAutoMovieMotionFrameTargetRoot {
  /** The variant. */
  type: "root";

  /** The entity's subject; the acting performer when absent. */
  entity?: string;
}

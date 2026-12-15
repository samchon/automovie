import type { IAutoMovieMotionHumanObject } from "./IAutoMovieMotionHumanObject";

/** An object placed by a rigid world transform. */
export interface IAutoMovieMotionHumanObjectRigidPlacement
  extends IAutoMovieMotionHumanObject.IRigidPlacementFields {
  /** Discriminant of the rigid world frame. */
  type: "rigid";
}

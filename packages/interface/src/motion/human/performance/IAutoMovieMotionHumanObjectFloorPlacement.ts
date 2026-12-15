import type { IAutoMovieMotionHumanObject } from "./IAutoMovieMotionHumanObject";

/** An object stood on a floor point with a yaw. */
export interface IAutoMovieMotionHumanObjectFloorPlacement
  extends IAutoMovieMotionHumanObject.IFloorPlacementFields {
  /** Discriminant of the floor placement. */
  type: "floor";
}

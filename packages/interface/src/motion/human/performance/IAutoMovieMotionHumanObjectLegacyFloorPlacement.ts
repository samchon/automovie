import type { IAutoMovieMotionHumanObject } from "./IAutoMovieMotionHumanObject";

/** An earlier untagged floor placement, read as `IFloorPlacement`. */
export interface IAutoMovieMotionHumanObjectLegacyFloorPlacement
  extends IAutoMovieMotionHumanObject.IFloorPlacementFields {
  /** Absent: the supplied `at` and `yaw` identify it. */
  type?: never;
}

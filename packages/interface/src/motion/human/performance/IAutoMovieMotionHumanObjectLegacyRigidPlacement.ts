import type { IAutoMovieMotionHumanObject } from "./IAutoMovieMotionHumanObject";

/** An earlier untagged rigid placement, read as `IRigidPlacement`. */
export interface IAutoMovieMotionHumanObjectLegacyRigidPlacement
  extends IAutoMovieMotionHumanObject.IRigidPlacementFields {
  /** Absent: the supplied `position` and `rotation` identify it. */
  type?: never;
}

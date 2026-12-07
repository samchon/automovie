import type {
  IAutoMovieMotionStride,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A foot's goal at one second. */
export interface ILeggedPoseGoal {
  foot: IAutoMovieMotionStride.IFoot;
  /** The sole's target, world metres. */
  target: IAutoMovieVector3;
  /** The tip link's world attitude for the sole's heading and ground. */
  rotation: IAutoMovieQuaternion;
  /** Where that puts the tip link's joint, world metres. */
  tip: IAutoMovieVector3;
}

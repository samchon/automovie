import type { IAutoMovieJointPose, IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

/** A body's attitude and joints at one instant, without its place. */
export interface IPosture {
  /** Degrees turned about the vertical from the entry, and degrees per second. */
  heading: number;
  turning: number;

  /** The root's world attitude. */
  rotation: IAutoMovieQuaternion;

  /** Radians per second in the world. */
  spin: IAutoMovieVector3;

  /** The bones that the postures move. */
  joints: readonly IAutoMovieJointPose[];
}

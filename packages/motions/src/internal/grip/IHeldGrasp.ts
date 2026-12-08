import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The grasp `affordance` lays on the site: the wrist, the hand's rotation, the
 * closed digits, the grasped width and the freedom it leaves.
 */
export interface IHeldGrasp {
  point: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
  joints: IAutoMovieMotionHumanPosture["joints"];
  aperture: number;
  freedom: IAutoMovieMotionContactFreedom | undefined;
}

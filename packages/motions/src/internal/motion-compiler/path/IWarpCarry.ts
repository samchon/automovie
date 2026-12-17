import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The motion a root warp adds to the whole body at one second. */
export interface IWarpCarry {
  /** The root's world frame beneath the warp. */
  root: IAutoMovieRigidTransform;

  /** The turn about world +Y through the root. */
  turn: IAutoMovieQuaternion;

  /** The shift after the turn, metres. */
  shift: IAutoMovieVector3;
}

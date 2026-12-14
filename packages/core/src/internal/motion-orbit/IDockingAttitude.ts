import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The docking attitude and its rate in the target's frame. */
export interface IDockingAttitude {
  rotation: IAutoMovieQuaternion;
  angularVelocity: IAutoMovieVector3;
}

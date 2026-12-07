import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** One ankle placed on its stretcher with the foot's ball bearing. */
export interface IScullStretcher {
  ankle: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
  contact: IAutoMovieVector3;
}

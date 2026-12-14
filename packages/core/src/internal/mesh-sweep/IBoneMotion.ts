import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** One bone's rigid motion from rest to pose: its rotation and its point map. */
export interface IBoneMotion {
  rotation: IAutoMovieQuaternion;
  apply: (point: IAutoMovieVector3) => IAutoMovieVector3;
}

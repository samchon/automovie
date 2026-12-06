import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A bone's frame: its turn undone and a world point in it.
 */
export interface ILocal {
  unturn: IAutoMovieQuaternion;
  local: (point: IAutoMovieVector3) => IAutoMovieVector3;
}

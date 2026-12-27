import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** How a root is turned at one second. */
export interface ITurn {
  readonly rotation: IAutoMovieQuaternion;

  /** Degrees per second in the world. */
  readonly angular: IAutoMovieVector3;
}

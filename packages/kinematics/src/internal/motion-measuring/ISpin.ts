import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A turn with its first and second rates, in the axes before the turn, radians and seconds. */
export interface ISpin {
  readonly rotation: IAutoMovieQuaternion;
  readonly turning: IAutoMovieVector3;
  readonly turningRate: IAutoMovieVector3;
}

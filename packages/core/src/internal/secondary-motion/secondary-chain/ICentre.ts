import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The origin and inverse rotation of the centre space. */
export interface ICentre {
  translation: IAutoMovieVector3;
  inverse: IAutoMovieQuaternion;
}

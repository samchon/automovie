import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The displayed root attitude and its displacement from the translating origin. */
export interface IClothCapsuleOrientation {
  readonly rotation: IAutoMovieQuaternion;
  readonly offset: IAutoMovieVector3;
}

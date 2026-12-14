import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A sampled carrier frame for testing the resolved world plant. */
export interface IRangeNode {
  translation: IAutoMovieVector3;
  inverse: IAutoMovieQuaternion;
}

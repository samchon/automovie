import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IJointTransform {
  /*
   * Rotation of `P R^-1`.
   */
  rotation: IAutoMovieQuaternion;

  /*
   * Translation of `P R^-1`, metres.
   */
  translation: IAutoMovieVector3;

  /*
   * Dual part `0.5 (t, 0) q` of the transform's dual quaternion.
   */
  dual: IAutoMovieQuaternion;
}

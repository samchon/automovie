import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The palm laid on the thigh at a posture and an action second.
 */
export interface IBrace {
  /** The palm surface's point, world metres, stood off the skin. */
  point: IAutoMovieVector3;

  /** The hand's rotation laying the palm face down along the thigh. */
  rotation: IAutoMovieQuaternion;

  /** The place's +Y: the skin's outward normal, or world up. */
  normal: IAutoMovieVector3;
}

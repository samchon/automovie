import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The local motion a joint adds after its rest: a translation and a rotation,
 * both in the link's rest frame.
 */
export interface IArticulatedMotion {
  /** Metres along the rest frame's axes. */
  translation: IAutoMovieVector3;

  /** The turn after the rest rotation. */
  rotation: IAutoMovieQuaternion;
}

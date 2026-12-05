import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * Canonical endpoint data shared by the jump's free-flight shape and COM.
 */

/**
 * One achieved leg in the canonical root frame.
 */
export interface IJumpStateLeg {
  /**
   * Achieved ankle, root-frame metres.
   */
  point: IAutoMovieVector3;
  /**
   * Achieved knee used as its free bend pole, root-frame metres.
   */
  bend: IAutoMovieVector3;
  /**
   * Achieved foot rotation in the root frame.
   */
  rotation: IAutoMovieQuaternion;
}

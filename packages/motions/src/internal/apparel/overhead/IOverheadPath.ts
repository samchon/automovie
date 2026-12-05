
import type {
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * The prepared path.
 */
export interface IOverheadPath {
  /**
   * The loop's frame at a ratio of the path in [0, 1].
   */
  at: (ratio: number) => IAutoMovieRigidTransform;

  /**
   * The frame above the crown, where the hands reach highest.
   */
  apex: IAutoMovieRigidTransform;

  /**
   * The worn frame.
   */
  worn: IAutoMovieRigidTransform;

  /**
   * The length the pivots travel, metres.
   */
  length: number;

  /**
   * Where the assisting hand releases, as a fraction of the stroke.
   */
  assistUntil?: number;
}

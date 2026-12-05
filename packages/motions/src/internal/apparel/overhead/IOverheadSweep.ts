
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Signed gap and maximum distance of any checked point from a pivot.
 */
export interface IOverheadSweep {
  /**
   * The distance to the nearest obstacle at a placed frame, metres.
   */
  gap: (frame: IAutoMovieRigidTransform) => number;

  /**
   * A bound on the distance of any checked point from a local pivot.
   */
  radius: (pivot: IAutoMovieVector3) => number;
}

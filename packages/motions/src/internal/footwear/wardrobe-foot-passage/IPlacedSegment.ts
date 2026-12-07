import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IPreparedShape } from "./IPreparedShape";

/**
 * A foot or toe segment placed in a frame.
 */
export interface IPlacedSegment {
  /**
   * The segment's collider shapes, each with its bounds prepared once.
   */
  shapes: readonly IPreparedShape[];

  /**
   * Its bone frame in the frame.
   */
  pose: IAutoMovieRigidTransform;
}

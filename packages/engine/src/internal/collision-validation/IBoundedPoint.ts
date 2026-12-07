import { IAutoMovieVector3 } from "@automovie/interface";

import type { IFloatInterval } from "./IFloatInterval";

/**
 * One bounded point at a normalized sample time.
 */
export interface IBoundedPoint {
  /**
   * Approximate point, used only to find useful candidates.
   */
  value: IAutoMovieVector3;
  /**
   * Enclosures of the actual affine point.
   */
  bounds: Record<keyof IAutoMovieVector3, IFloatInterval>;
}

import type { IAutoMovieAffordance } from "@automovie/interface";

/**
 * A surface with both spans available for fitting the landing stance.
 */
export interface ISurface extends IAutoMovieAffordance {
  /**
   * Horizontal span along the surface's +X axis, metres.
   */
  width: number;

  /**
   * Horizontal span along the surface's +Z axis, metres.
   */
  depth: number;
}

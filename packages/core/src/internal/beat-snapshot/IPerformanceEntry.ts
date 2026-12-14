import { IAutoMovieShot } from "@automovie/interface";

/**
 * A borrowed performance and its original shot-list position, held by the
 * snapshot's per-call node index.
 */
export interface IPerformanceEntry {
  /**
   * Motion reference and startOffset defining this node's pose-local clock.
   */
  performance: IAutoMovieShot["performances"][number];

  /**
   * Original shot.performances position named by duplicate-node errors.
   */
  index: number;
}

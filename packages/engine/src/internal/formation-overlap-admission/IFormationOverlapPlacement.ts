import { IAutoMovieVector3 } from "@automovie/interface";

import type { IFormationOverlapUnit } from "./IFormationOverlapUnit";

/**
 * Pair one sampled member world point with its unit and slot identity.
 *
 * The row lets the grid recover the same tier-aware unit pair.
 *
 * It represents one time sample rather than a swept collision trajectory.
 *
 * World-point, unit and zero-based slot meanings are stated.
 *
 * Each placed member adds one fixed wrapper plus a point.
 *
 * Grid neighbor comparisons reuse the same placement row.
 *
 * Per-time grid/row owners release it after that sample, with no native body
 * retained.
 */
export interface IFormationOverlapPlacement {
  /**
   * Unit this member stands in.
   */
  unit: IFormationOverlapUnit;

  /**
   * Zero-based slot it is.
   */
  slot: number;

  /**
   * Where it stands at the sampled time.
   */
  point: IAutoMovieVector3;
}

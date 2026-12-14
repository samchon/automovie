import type { IAutoMovieSubjectBox } from "@automovie/interface";

import type { IPreparedPart } from "./IPreparedPart";

/**
 * Candidate refinement over parts that share a world envelope.
 */
export interface ICollisionRegion {
  /**
   * Stable key used to order deterministic refinement.
   */
  id: string;
  /**
   * Union of all conservative part bounds.
   */
  bounds: IAutoMovieSubjectBox;
  /**
   * Prepared members in stable path order.
   */
  parts: IPreparedPart[];
}

import type { AutoMovieFurnishingWall } from "@automovie/interface";

import type { IFurnishingRectPlacement } from "./IFurnishingRectPlacement";

/**
 * Each piece's placement and the wall each wall piece stands on.
 */
export interface IResolveFurnishingPiecesResult {
  /**
   * Placements by role, in record order.
   */
  placed: Map<string, IFurnishingRectPlacement>;

  /**
   * The wall of each piece a `wall` relation placed, by role.
   */
  walls: Map<string, AutoMovieFurnishingWall>;
}

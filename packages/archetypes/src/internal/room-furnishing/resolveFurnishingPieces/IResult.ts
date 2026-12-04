import type { AutoMovieFurnishingWall } from "@automovie/interface";
import * as FurnishingRect from "../FurnishingRect";

/**
 * Each piece's placement and the wall each wall piece stands on.
 */
export interface IResult {
  /*
   * Placements by role, in record order.
   */
  placed: Map<string, FurnishingRect.IPlacement>;

  /*
   * The wall of each piece a `wall` relation placed, by role.
   */
  walls: Map<string, AutoMovieFurnishingWall>;
}

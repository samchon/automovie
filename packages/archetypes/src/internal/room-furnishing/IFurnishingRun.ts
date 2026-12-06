import type { AutoMovieFurnishingWall } from "@automovie/interface";

/**
 * One wall piece's run interval, for an `after` relation.
 */
export interface IFurnishingRun {
  /**
   * The wall the piece stands on.
   */
  wall: AutoMovieFurnishingWall;

  /**
   * Distance in metres from the run's start corner to the box's far end.
   */
  end: number;
}

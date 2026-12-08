import type { IHumanFitBalanceBaseThrough } from "./IHumanFitBalanceBaseThrough";
import type { IHumanFitFloorVector } from "./IHumanFitFloorVector";

/**
 * A base's half-planes, in one order: each its anchor, its inward normal and
 * the corners it passes through.
 */
export interface IHumanFitBalanceBasePlanes {
  /**
   * A floor point each half-plane passes through, world metres.
   */
  anchors: IHumanFitFloorVector[];

  /**
   * Each half-plane's unit inward direction.
   */
  normals: IHumanFitFloorVector[];

  /**
   * Each half-plane's corners among the hull's.
   */
  through: IHumanFitBalanceBaseThrough[];
}

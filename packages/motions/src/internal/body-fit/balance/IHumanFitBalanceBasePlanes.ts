import type { IHumanFitBalanceBaseThrough } from "./IHumanFitBalanceBaseThrough";
import type {
  IPlanesAnchorsItem,
} from "./i-human-fit-balance-base-planes/IPlanesAnchorsItem";
import type {
  IPlanesNormalsItem,
} from "./i-human-fit-balance-base-planes/IPlanesNormalsItem";

/**
 * A base's half-planes, in one order: each its anchor, its inward normal and
 * the corners it passes through.
 */
export interface IHumanFitBalanceBasePlanes {
  /**
   * A floor point each half-plane passes through, world metres.
   */
  anchors: IPlanesAnchorsItem[];

  /**
   * Each half-plane's unit inward direction.
   */
  normals: IPlanesNormalsItem[];

  /**
   * Each half-plane's corners among the hull's.
   */
  through: IHumanFitBalanceBaseThrough[];
}

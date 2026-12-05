import type { IHumanFitBalanceBaseThrough } from "./IHumanFitBalanceBaseThrough";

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

type IPlanesNormalsItem = { x: number; z: number };

type IPlanesAnchorsItem = { x: number; z: number };

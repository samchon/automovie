import type { ITableSolid } from "./ITableSolid";

/** Upright slab in metres, positioned by its upper face rather than its centre. */
export interface ITableTopFace {
  /** Structural arm that supplied this upper plane. */
  readonly solids: readonly ITableSolid[];
  /** Stable part identity shared with the solid writer. */
  readonly part: "top";
  /**
   * Elevation of the upper surface.
   * @exclusiveMinimum 0
   */
  readonly height: number;
  /**
   * Full span along X.
   * @exclusiveMinimum 0
   */
  readonly length: number;
  /**
   * Full span along Z.
   * @exclusiveMinimum 0
   */
  readonly depth: number;
  /**
   * Thickness below the upper surface.
   * @exclusiveMinimum 0
   */
  readonly slab: number;
}

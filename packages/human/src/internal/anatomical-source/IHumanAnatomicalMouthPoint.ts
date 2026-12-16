import type { IPrepareHumanSkinOptions } from "../skin-rig/IPrepareHumanSkinOptions";

/** A registered point on one independent oral part in the same generation. */
export interface IHumanAnatomicalMouthPoint {
  /**
   * Part ordinal in the prepared mouth.
   *
   * @type int64
   * @minimum 0
   */
  readonly owner: number;
  /** Part occurrence before skin preparation. */
  readonly piece: NonNullable<IPrepareHumanSkinOptions["mouthPieces"]>[number];
  /**
   * Vertex ordinal in this part.
   *
   * @type int64
   * @minimum 0
   */
  readonly raw: number;
}

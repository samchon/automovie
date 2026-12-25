import type { IGarmentSurface } from "./IGarmentSurface";

/** A cloth divided for a picture, whose vertices are found again for every solved shape. */
export interface IGarmentDrawing {
  readonly surface: IGarmentSurface;
  /** Points that the solve moves. They are the first ones of the surface. */
  readonly solved: number;
  /** Cloths at each point of a free edge. Where two pieces meet, those of the thicker one. */
  readonly stacks: ReadonlyMap<number, number>;
  /**
   * Find all points of the surface, three coordinates each.
   *
   * @returns `flat`: the points on the flat faces of the solved cloth. `bent`: the points on
   *   its curve.
   */
  readonly place: (
    positions: ArrayLike<number>,
  ) => { flat: Float64Array; bent: Float64Array };
}

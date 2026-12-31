import type { ILaidSheetSurface } from "./ILaidSheetSurface";

/** A laid sheet whose mesh follows its straight holds, with the points that each hold fixes. */
export interface IHeldSheetSurface extends ILaidSheetSurface {
  /**
   * Points held by each hold in rising order, one list per hold in the order of the holds. A point
   * where holds meet is in the list of each.
   */
  readonly held: readonly (readonly number[])[];

  /**
   * Measured upper bound in metres on the longest final triangle edge across all
   * panels. Present only for a diameter request. Compare with the requested
   * limit before relying on it, since a seam or clamp can change an edge.
   */
  readonly diameter?: number;
}

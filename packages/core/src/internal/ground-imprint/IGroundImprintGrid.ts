import type { IGroundImprintBounds } from "./IGroundImprintBounds";

/** A rectilinear lattice footprint and its interior column weight. */
export interface IGroundImprintGrid {
  bounds: IGroundImprintBounds;
  parts: readonly IGroundImprintBounds[];
  area: number;
  weight: (x: number, z: number) => number;
}

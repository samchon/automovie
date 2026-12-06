/** One physical position shared by its incident render vertices. */
export interface IEmittedSupportLoftVertex {
  /** Canonical metre coordinates in the loft's local XYZ frame. */
  point: [number, number, number];

  /** Ordinal in the mesh's physical source table. */
  id: number;

  /** Metre error allowance for another construction of the same vertex. */
  roundoff: number;
}

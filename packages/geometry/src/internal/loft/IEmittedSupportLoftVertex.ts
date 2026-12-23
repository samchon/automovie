/** One physical position shared by its incident render vertices. */
export interface IEmittedSupportLoftVertex {
  /** Canonical metre coordinates in the loft's local XYZ frame. */
  point: [number, number, number];

  /** The same position in the coordinates of its section, metres. */
  section: [number, number];

  /** Ordinal in the mesh's physical source table. */
  id: number;

  /** Metre error allowance for another construction of the same vertex. */
  roundoff: number;
}

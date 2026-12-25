/** What is drawn of the contents of a vessel. Triangles of nine numbers each, outward, metres. */
export interface IVesselCut {
  /** Where they touch the vessel. */
  readonly walls: Float64Array;

  /** Their surface. */
  readonly lid: Float64Array;
}

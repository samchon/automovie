/** Closest place of a loft to a point. */
export interface ILoftSolidReading {
  /** Signed distance, negative inside. */
  distance: number;
  /** Outward normal at the closest place. */
  normal: [number, number, number];
  /** Vertices of the closest triangle and their shares. */
  vertices: [number, number, number];
  shares: [number, number, number];
}

/** Smallest cell edge that the surface crosses, and the cells around it. */
export interface ILoftCrossing {
  /**
   * Three or four different cells, in order around the edge. A mirrored one is
   * the reflection of the cell with that number.
   */
  readonly cells: readonly { readonly cell: number; readonly mirrored: boolean }[];
  /** Lower end of the edge, its direction and its length. */
  readonly from: readonly [number, number, number];
  readonly axis: number;
  readonly size: number;
  /** Whether the lower end lies inside the solid. */
  readonly inside: boolean;
}

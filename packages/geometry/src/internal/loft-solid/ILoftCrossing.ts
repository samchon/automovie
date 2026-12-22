/** Smallest cell edge that the surface crosses, and the cells around it. */
export interface ILoftCrossing {
  /** Numbers of three or four different cells, in order around the edge. */
  readonly cells: readonly number[];
  /** Lower end of the edge, its direction and its length. */
  readonly from: readonly [number, number, number];
  readonly axis: number;
  readonly size: number;
  /** Whether the lower end lies inside the solid. */
  readonly inside: boolean;
}

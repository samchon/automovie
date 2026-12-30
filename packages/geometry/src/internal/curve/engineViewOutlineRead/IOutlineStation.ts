/** Coordinate and derivatives shared by outlines with the same station map. */
export interface IOutlineStation {
  readonly x: number;
  readonly change: [number, number] | null;
  /** Last natural spline span within this station's outline reads. */
  span: number;
}

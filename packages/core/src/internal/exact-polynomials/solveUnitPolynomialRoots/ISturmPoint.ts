/**
 * A Sturm sequence's sign variations at a point, and whether the point is a
 * root.
 */
export interface ISturmPoint {
  readonly root: boolean;
  readonly variations: number;
}

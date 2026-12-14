/**
 * One edge of a support polygon in plan: its first end, its run, the run's
 * square and length.
 */
export interface IEdge {
  x: number;
  z: number;
  ex: number;
  ez: number;
  span: number;
  length: number;
}

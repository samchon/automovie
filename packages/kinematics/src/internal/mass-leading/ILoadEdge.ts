/** A relation between two bodies, -1 for the world. */
export interface ILoadEdge {
  readonly relation: number;
  readonly ends: readonly [a: number, b: number];

  /** Normal force in newtons, when declared independently of mass. */
  readonly force: number | null;

  /** The stated share of the weight, or `null`. */
  readonly share: number | null;
}

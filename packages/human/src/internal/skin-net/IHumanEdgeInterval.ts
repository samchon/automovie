/** Directed span on the earliest recorded physical parent, before promoted knots. */
export interface IHumanEdgeInterval {
  readonly parent: readonly [number, number];
  readonly from: number;
  readonly to: number;
}

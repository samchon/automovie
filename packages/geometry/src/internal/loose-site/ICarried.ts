/** The points that carry a site, each once, with their weights. */
export interface ICarried {
  /** Numbers of the points. */
  readonly points: readonly number[];

  /** Their weights, together 1. */
  readonly weights: readonly number[];
}

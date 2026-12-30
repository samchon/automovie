/** Ordered loop edges of a change in section resolution. */
export interface IHumanJoinStrip {
  readonly first: readonly number[];
  readonly second: readonly number[];
  /** First guide triangle of the opposite strip when drawn by reflection. */
  readonly mirror?: number;
}
